from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from typing import Any
import uuid

from app.database import get_db
from app.models.user import User, RoleEnum
from app.models.faculty import Faculty
from app.models.core import Section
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
    
    # 1. Try by Email
    result = await db.execute(select(User).where(User.email == identifier))
    user = result.scalars().first()
    
    # 2. Try by Faculty Code
    if not user:
        fac_result = await db.execute(select(Faculty).where(Faculty.employee_code == identifier))
        fac = fac_result.scalars().first()
        if fac and fac.user_id:
            user_result = await db.execute(select(User).where(User.id == fac.user_id))
            user = user_result.scalars().first()
            
    # 3. Try by Section Name
    if not user:
        sec_result = await db.execute(select(Section).where(Section.name == identifier))
        sec = sec_result.scalars().first()
        if sec and sec.user_id:
            user_result = await db.execute(select(User).where(User.id == sec.user_id))
            user = user_result.scalars().first()
            
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect login credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
        
    if not user.is_active:
        raise HTTPException(status_code=400, detail="Inactive user")

    # If no password is set, trigger the setup flow automatically
    if not user.hashed_password:
        setup_code = ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
        user.access_code = setup_code
        await db.commit()
        if user.email:
            await EmailService.send_setup_code(user.email, setup_code, user.first_name, context=user.role)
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
        fac_result = await db.execute(select(Faculty).where(Faculty.user_id == user.id))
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
    identifier: str
    setup_code: str
    new_password: str

@router.post("/setup-password")
async def setup_password(req: SetupPasswordRequest, db: AsyncSession = Depends(get_db)):
    # Find user by code
    result = await db.execute(select(User).where(User.access_code == req.setup_code))
    user = result.scalars().first()
    
    if not user:
        raise HTTPException(status_code=400, detail="Invalid setup code")
        
    user.hashed_password = get_password_hash(req.new_password)
    user.access_code = None
    await db.commit()
    return {"msg": "Password setup successfully"}

class ForgotPasswordRequest(BaseModel):
    identifier: str

@router.post("/forgot-password")
async def forgot_password(req: ForgotPasswordRequest, db: AsyncSession = Depends(get_db)):
    identifier = req.identifier
    # 1. Try by Email
    result = await db.execute(select(User).where(User.email == identifier))
    user = result.scalars().first()
    
    # 2. Try by Faculty Code
    if not user:
        fac_result = await db.execute(select(Faculty).where(Faculty.employee_code == identifier))
        fac = fac_result.scalars().first()
        if fac and fac.user_id:
            user_result = await db.execute(select(User).where(User.id == fac.user_id))
            user = user_result.scalars().first()
            
    # 3. Try by Section Name
    if not user:
        sec_result = await db.execute(select(Section).where(Section.name == identifier))
        sec = sec_result.scalars().first()
        if sec and sec.user_id:
            user_result = await db.execute(select(User).where(User.id == sec.user_id))
            user = user_result.scalars().first()
            
    if not user:
        raise HTTPException(status_code=400, detail="User not found")
        
    setup_code = ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
    user.access_code = setup_code
    await db.commit()
    
    if user.email:
        await EmailService.send_forgot_password(user.email, setup_code, user.first_name)
        
    return {"msg": "Reset code sent to registered email"}

@router.post("/register", response_model=Token)
async def register(
    user_in: RegisterUser,
    db: AsyncSession = Depends(get_db)
) -> Any:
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
        role=RoleEnum.ADMIN # Defaulting to ADMIN for registration in this MVP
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
    result = await db.execute(select(User).where(User.access_code == req.access_code))
    user = result.scalars().first()
    
    if not user:
        raise HTTPException(
            status_code=400,
            detail="Invalid access code. Please check and try again.",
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
    result = await db.execute(select(User).where(User.email == email))
    user = result.scalars().first()

    if not user:
        # User not found -> Redirect to linking page
        link_url = f"http://localhost:5173/auth/link?email={urllib.parse.quote(email)}&provider={provider}&firstName={urllib.parse.quote(first_name)}&lastName={urllib.parse.quote(last_name)}&portal={urllib.parse.quote(portal_intent)}"
        return RedirectResponse(link_url)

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
    user_json = urllib.parse.quote(f'{{"id":"{user.id}","email":"{user.email}","role":"{user.role}","first_name":"{user.first_name}","last_name":"{user.last_name}","institution_id":"{user.institution_id}"}}')
    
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
    return {"message": "Profile updated successfully"}

@router.put("/me/password")
async def update_password(req: PasswordUpdateRequest, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    if not current_user.hashed_password:
        raise HTTPException(status_code=400, detail="No password set currently. Use password setup.")
    if not verify_password(req.current_password, current_user.hashed_password):
        raise HTTPException(status_code=400, detail="Incorrect current password")
    
    current_user.hashed_password = get_password_hash(req.new_password)
    await db.commit()
    return {"message": "Password updated successfully"}
