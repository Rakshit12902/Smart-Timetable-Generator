from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import or_
from typing import Any, Optional
import uuid

from app.database import get_db
from app.models.user import User, RoleEnum
from app.models.faculty import Faculty
from app.models.core import Section, Semester, Program, Department
from app.core.security import verify_password, get_password_hash, create_access_token
from app.services.email_service import EmailService
from pydantic import BaseModel, EmailStr
import random
import string

router = APIRouter()

class RegisterUser(BaseModel):
    email: EmailStr
    password: str
    first_name: str
    last_name: str
    institution_id: str

class LinkAccountRequest(BaseModel):
    email: EmailStr
    provider: str
    first_name: str
    last_name: str
    access_code: str
    portal: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: dict

async def resolve_user(identifier: str, db: AsyncSession) -> Optional[User]:
    if not identifier:
        return None
    clean_id = identifier.strip()

    # 1. Try direct User Email match (case-insensitive)
    result = await db.execute(select(User).where(User.email.ilike(clean_id)).where(User.deleted_at == None))
    user = result.scalars().first()
    if user:
        return user

    # 2. Try by Faculty Code or Faculty Email
    fac_result = await db.execute(
        select(Faculty).where(
            or_(
                Faculty.employee_code.ilike(clean_id),
                Faculty.email.ilike(clean_id)
            )
        ).where(Faculty.deleted_at == None)
    )
    fac = fac_result.scalars().first()
    if fac:
        if fac.user_id:
            user_result = await db.execute(select(User).where(User.id == fac.user_id).where(User.deleted_at == None))
            user = user_result.scalars().first()
            if user:
                return user
        # If no User linked yet, automatically create and link one
        new_u = User(
            email=fac.email or f"faculty_{fac.employee_code.lower()}@college.edu",
            first_name=fac.first_name,
            last_name=fac.last_name,
            role=RoleEnum.FACULTY,
            institution_id=fac.institution_id,
            department_id=fac.department_id,
            is_active=True
        )
        db.add(new_u)
        await db.flush()
        fac.user_id = new_u.id
        await db.commit()
        return new_u

    # 3. Try Section resolution (e.g. "CSE-A", "CSE A", "BTECH-A", "A", etc.)
    # 3a. Direct Section Name match (case-insensitive)
    sec_result = await db.execute(select(Section).where(Section.name.ilike(clean_id)).where(Section.deleted_at == None))
    sec = sec_result.scalars().first()
    
    # 3b. Composite match: if identifier contains hyphen, space, or numbers (e.g. "CSE-A", "BTECH-A", "CSE-1-A")
    if not sec:
        # Search all sections joined with semester, program, department
        all_secs = await db.execute(
            select(Section, Semester, Program, Department)
            .join(Semester, Section.semester_id == Semester.id)
            .join(Program, Semester.program_id == Program.id)
            .join(Department, Program.department_id == Department.id)
            .where(Section.deleted_at == None)
        )
        norm_id = clean_id.upper().replace("-", "").replace(" ", "").replace("_", "")
        for s_obj, sem_obj, prog_obj, dept_obj in all_secs.all():
            candidates = [
                f"{dept_obj.code}{s_obj.name}".upper(),
                f"{dept_obj.code}{sem_obj.semester_number}{s_obj.name}".upper(),
                f"{prog_obj.code}{s_obj.name}".upper(),
                f"{prog_obj.code}{sem_obj.semester_number}{s_obj.name}".upper(),
                f"{dept_obj.name}{s_obj.name}".upper(),
                f"SECTION{s_obj.name}".upper()
            ]
            if any(norm_id == c.replace("-", "").replace(" ", "").replace("_", "") for c in candidates):
                sec = s_obj
                break

    if sec:
        if sec.user_id:
            user_result = await db.execute(select(User).where(User.id == sec.user_id).where(User.deleted_at == None))
            user = user_result.scalars().first()
            if user:
                return user
        # Auto-create student user for section if missing
        new_sec_user = User(
            email=f"section_{sec.id.hex[:8]}@college.edu",
            first_name=f"Section",
            last_name=sec.name,
            role=RoleEnum.STUDENT,
            institution_id=sec.institution_id,
            is_active=True
        )
        db.add(new_sec_user)
        await db.flush()
        sec.user_id = new_sec_user.id
        await db.commit()
        return new_sec_user

    return None

@router.post("/login")
async def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: AsyncSession = Depends(get_db)
) -> Any:
    """
    OAuth2 compatible token login, get an access token for future requests
    """
    identifier = form_data.username
    password = form_data.password
    
    user = await resolve_user(identifier, db)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect login credentials. Please check your Email, Faculty Code, or Section Name.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Student portal is disabled
    user_role_str = str(getattr(user.role, 'value', user.role)).upper()
    if user_role_str == "STUDENT" or (form_data.scopes and form_data.scopes[0].upper() == "STUDENT"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Student portal has been disabled.")

    # Validate that role matches if portal was specified in scope/username or payload context
    if form_data.scopes:
        expected_role = form_data.scopes[0].upper()
        if expected_role == "SUPERADMIN": expected_role = "SUPER_ADMIN"
        if expected_role == "ADMIN": expected_role = "DEPT_ADMIN"
        
        if expected_role == "SUPER_ADMIN" and user_role_str != "SUPER_ADMIN":
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="This account does not have SuperAdmin permissions.")
        elif expected_role in ["ADMIN", "DEPT_ADMIN"] and user_role_str not in ["ADMIN", "DEPT_ADMIN"]:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="This account does not have Department Admin permissions.")
        elif expected_role == "FACULTY" and user_role_str != "FACULTY":
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="This account is not registered as Faculty.")
        
    if not user.is_active:
        raise HTTPException(status_code=400, detail="Inactive user")

    # If no password is set, trigger the setup flow automatically
    if not user.hashed_password:
        setup_code = ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
        user.access_code = setup_code
        await db.commit()
        if user.email:
            await EmailService.send_setup_code(user.email, setup_code, user.first_name or "", context=user.role)
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="SETUP_REQUIRED"
        )
        
    if not verify_password(password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    context_id = None
    context_name = None
    if user.role == RoleEnum.STUDENT:
        sec_result = await db.execute(select(Section).where(Section.user_id == user.id))
        sec = sec_result.scalars().first()
        if sec:
            context_id = str(sec.id)
            context_name = sec.name
            
            # Fetch Department Name for detailed display
            from app.models.core import Semester, Program, Department
            dept_query = await db.execute(
                select(Department.name)
                .join(Program, Program.department_id == Department.id)
                .join(Semester, Semester.program_id == Program.id)
                .where(Semester.id == sec.semester_id)
            )
            dept_name = dept_query.scalar()
            if dept_name:
                context_name = f"{sec.name} - {dept_name}"
    elif user.role == RoleEnum.FACULTY:
        fac_result = await db.execute(select(Faculty).where(Faculty.user_id == user.id).where(Faculty.deleted_at == None))
        fac = fac_result.scalars().first()
        if fac:
            context_id = str(fac.id)
            context_name = f"{fac.first_name} {fac.last_name}"
    elif user.role in [RoleEnum.ADMIN, RoleEnum.DEPT_ADMIN]:
        if user.department_id:
            from app.models.core import Department
            dept_result = await db.execute(select(Department).where(Department.id == user.department_id))
            dept = dept_result.scalars().first()
            if dept:
                context_id = str(dept.id)
                context_name = dept.name

    access_token = create_access_token(
        data={"sub": str(user.id), "role": user.role, "institution_id": str(user.institution_id)}
    )
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "context_id": context_id,
        "context_name": context_name,
        "user": {
            "id": str(user.id),
            "email": user.email,
            "role": user.role,
            "first_name": user.first_name,
            "last_name": user.last_name,
            "institution_id": str(user.institution_id) if user.institution_id else None
        }
    }

class SetupPasswordRequest(BaseModel):
    identifier: Optional[str] = None
    setup_code: str
    new_password: str

@router.post("/setup-password")
async def setup_password(req: SetupPasswordRequest, db: AsyncSession = Depends(get_db)):
    # Find user by code
    result = await db.execute(select(User).where(User.access_code == req.setup_code).where(User.deleted_at == None))
    user = result.scalars().first()
    
    if not user or not user.is_active:
        raise HTTPException(status_code=400, detail="Invalid or expired setup code")
        
    if req.identifier:
        # Validate that identifier matches user email or employee code if passed
        identifier_match = False
        if user.email and user.email.lower() == req.identifier.lower():
            identifier_match = True
        else:
            fac_res = await db.execute(select(Faculty).where(Faculty.user_id == user.id).where(Faculty.deleted_at == None))
            fac_rec = fac_res.scalars().first()
            if fac_rec and fac_rec.employee_code == req.identifier:
                identifier_match = True
            sec_res = await db.execute(select(Section).where(Section.user_id == user.id).where(Section.deleted_at == None))
            sec_rec = sec_res.scalars().first()
            if sec_rec and sec_rec.name == req.identifier:
                identifier_match = True
        if not identifier_match:
            raise HTTPException(status_code=400, detail="Identifier does not match the setup code")
        
    user.hashed_password = get_password_hash(req.new_password)
    user.access_code = None
    await db.commit()
    return {"msg": "Password setup successfully"}

class ForgotPasswordRequest(BaseModel):
    identifier: str

@router.post("/forgot-password")
async def forgot_password(req: ForgotPasswordRequest, db: AsyncSession = Depends(get_db)):
    identifier = req.identifier
    user = await resolve_user(identifier, db)
            
    if not user or not user.is_active:
        raise HTTPException(status_code=400, detail="User not found or inactive")
        
    setup_code = ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
    user.access_code = setup_code
    await db.commit()
    
    if user.email:
        await EmailService.send_forgot_password(user.email, setup_code, user.first_name or "")
        
    return {"msg": "Reset code sent to registered email"}

from app.api.deps import get_current_active_user

@router.post("/register", response_model=Token)
async def register(
    user_in: RegisterUser,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
) -> Any:
    # Only Super Admin can create Admin users
    role_val = getattr(current_user.role, 'value', current_user.role)
    if str(role_val) not in ["SUPER_ADMIN", "ADMIN"]:
        raise HTTPException(status_code=403, detail="Not authorized to register new users.")

    # Check if user exists
    result = await db.execute(select(User).where(User.email == user_in.email))
    user = result.scalars().first()
    if user:
        raise HTTPException(
            status_code=400,
            detail="The user with this email already exists in the system.",
        )
    
    # Create new user
    new_user = User(
        email=user_in.email,
        hashed_password=get_password_hash(user_in.password),
        first_name=user_in.first_name,
        last_name=user_in.last_name,
        institution_id=uuid.UUID(user_in.institution_id),
        role=RoleEnum.ADMIN
    )
    db.add(new_user)
    await db.commit()
    await db.refresh(new_user)
    
    access_token = create_access_token(
        data={"sub": str(new_user.id), "role": new_user.role, "institution_id": str(new_user.institution_id)}
    )
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": str(new_user.id),
            "email": new_user.email,
            "role": new_user.role,
            "first_name": new_user.first_name,
            "last_name": new_user.last_name,
            "institution_id": str(new_user.institution_id)
        }
    }

@router.post("/link-account", response_model=Token)
async def link_account(
    req: LinkAccountRequest,
    db: AsyncSession = Depends(get_db)
) -> Any:
    # Look up user by access code
    result = await db.execute(select(User).where(User.access_code == req.access_code).where(User.deleted_at == None))
    user = result.scalars().first()
    
    if not user or not user.is_active:
        raise HTTPException(
            status_code=400,
            detail="Invalid access code or account is inactive.",
        )
        
    # Security Check: verify the role matches the portal intent
    portal_enum_str = req.portal.upper()
    if user.role != portal_enum_str and user.role != RoleEnum.ADMIN:
        raise HTTPException(
            status_code=403,
            detail=f"This access code is not authorized for the {req.portal} portal.",
        )

    # Prevent re-linking an already linked account (though clearing access_code prevents this)
    if user.email and user.email != req.email:
        raise HTTPException(
            status_code=400,
            detail="This account is already linked to a different email address.",
        )

    # Link the account
    user.email = req.email
    user.oauth_provider = req.provider
    # Optionally update first/last name if the DB has no name
    if not user.first_name:
        user.first_name = req.first_name
    if not user.last_name:
        user.last_name = req.last_name
    
    # Clear the access code so it can't be used again
    user.access_code = None
    
    await db.commit()
    await db.refresh(user)
    
    access_token = create_access_token(
        data={"sub": str(user.id), "role": user.role, "institution_id": str(user.institution_id)}
    )
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": str(user.id),
            "email": user.email,
            "role": user.role,
            "first_name": user.first_name,
            "last_name": user.last_name,
            "institution_id": str(user.institution_id) if user.institution_id else None
        }
    }

from fastapi import Request
from fastapi.responses import RedirectResponse
from app.core.oauth import oauth
import urllib.parse
import json

@router.get("/{provider}/login")
async def provider_login(provider: str, request: Request, portal: str = 'Admin'):
    # In Mock Mode, if there are no client secrets set, we bypass actual OAuth and jump to callback
    if provider == 'google' and not oauth.google.client_id:
        return RedirectResponse(f"/api/v1/auth/{provider}/callback?mock=true&portal={portal}")
    if provider == 'microsoft' and not oauth.microsoft.client_id:
        return RedirectResponse(f"/api/v1/auth/{provider}/callback?mock=true&portal={portal}")

    redirect_uri = request.url_for('provider_callback', provider=provider)
    # Store portal in the session to check it in callback
    request.session['portal_intent'] = portal
    return await oauth.create_client(provider).authorize_redirect(request, redirect_uri)

@router.get("/{provider}/callback")
async def provider_callback(provider: str, request: Request, db: AsyncSession = Depends(get_db)):
    mock = request.query_params.get('mock')
    portal_intent = request.query_params.get('portal') or request.session.get('portal_intent', 'Admin')

    if mock == 'true':
        # MOCK SSO LOGIN
        email = f"mock_{portal_intent.lower()}@institution.edu"
        first_name = "Mock"
        last_name = portal_intent
    else:
        # REAL SSO LOGIN
        token = await oauth.create_client(provider).authorize_access_token(request)
        user_info = token.get('userinfo')
        if not user_info:
            user_info = await oauth.create_client(provider).parse_id_token(request, token)
        email = user_info.get('email')
        first_name = user_info.get('given_name', '')
        last_name = user_info.get('family_name', '')

    if not email:
        return RedirectResponse("http://localhost:5173/login?error=InvalidOAuthData")

    # STRICT PROVISIONING: Lookup user
    result = await db.execute(select(User).where(User.email == email).where(User.deleted_at == None))
    user = result.scalars().first()

    if not user:
        # User not found -> Redirect to linking page
        link_url = f"http://localhost:5173/auth/link?email={urllib.parse.quote(email)}&provider={provider}&firstName={urllib.parse.quote(first_name)}&lastName={urllib.parse.quote(last_name)}&portal={urllib.parse.quote(portal_intent)}"
        return RedirectResponse(link_url)

    if not user.is_active:
        return RedirectResponse("http://localhost:5173/login?error=AccountDeactivated")

    # ROLE CONSTRAINT CHECK
    portal_enum_str = portal_intent.upper()
    if user.role != portal_enum_str and user.role != RoleEnum.ADMIN:
        # Note: We allow actual ADMINs to log into any portal if needed, but not vice versa
        error_msg = urllib.parse.quote(f"Unauthorized: You do not have permission to access the {portal_intent} portal.")
        return RedirectResponse(f"http://localhost:5173/login?error={error_msg}")

    # Generate our JWT
    access_token = create_access_token(
        data={"sub": str(user.id), "role": user.role, "institution_id": str(user.institution_id)}
    )

    # Convert user object to a safe JSON string for frontend to parse
    user_dict = {
        "id": str(user.id),
        "email": user.email,
        "role": str(user.role),
        "first_name": user.first_name,
        "last_name": user.last_name,
        "institution_id": str(user.institution_id) if user.institution_id else None
    }
    user_json = urllib.parse.quote(json.dumps(user_dict))
    
    return RedirectResponse(f"http://localhost:5173/auth/callback?token={access_token}&user={user_json}")

class ProfileUpdateRequest(BaseModel):
    first_name: str
    last_name: str
    email: str

class PasswordUpdateRequest(BaseModel):
    current_password: str
    new_password: str

from app.api.deps import get_current_active_user

@router.put("/me/profile")
async def update_profile(req: ProfileUpdateRequest, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    current_user.first_name = req.first_name
    current_user.last_name = req.last_name
    current_user.email = req.email
    await db.commit()
    await db.refresh(current_user)
    return {
        "message": "Profile updated successfully",
        "user": {
            "id": str(current_user.id),
            "email": current_user.email,
            "first_name": current_user.first_name,
            "last_name": current_user.last_name,
            "firstName": current_user.first_name,
            "lastName": current_user.last_name,
            "role": getattr(current_user.role, 'value', str(current_user.role))
        }
    }

@router.put("/me/password")
async def update_password(req: PasswordUpdateRequest, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    if not current_user.hashed_password:
        raise HTTPException(status_code=400, detail="No password set currently. Use password setup.")
    if not verify_password(req.current_password, current_user.hashed_password):
        raise HTTPException(status_code=400, detail="Incorrect current password")
    
    current_user.hashed_password = get_password_hash(req.new_password)
    await db.commit()
    return {"message": "Password updated successfully"}
