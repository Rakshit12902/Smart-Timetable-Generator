from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from typing import List
from uuid import UUID

from app.database import get_db
from app.models.user import User
from app.api.deps import get_current_active_user
from app.models.core import Semester, Section
from app.schemas.academic import SemesterCreate, SemesterResponse, SectionCreate, SectionResponse

router = APIRouter()

# --- Semesters ---

@router.get("/semesters/", response_model=List[SemesterResponse])
async def read_semesters(skip: int = 0, limit: int = 100, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    from app.models.core import Program
    query = select(Semester).where(Semester.institution_id == current_user.institution_id).where(Semester.deleted_at == None)
    
    role_val = str(getattr(current_user.role, 'value', current_user.role))
    if role_val in ["ADMIN", "DEPT_ADMIN"] and current_user.department_id:
        query = query.join(Program, Semester.program_id == Program.id).where(Program.department_id == current_user.department_id)
        
    result = await db.execute(query.offset(skip).limit(limit))
    return result.scalars().all()

@router.post("/semesters/", response_model=SemesterResponse)
async def create_semester(semester: SemesterCreate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    db_semester = Semester(**semester.model_dump(exclude={'institution_id'}), institution_id=current_user.institution_id)
    db.add(db_semester)
    await db.commit()
    await db.refresh(db_semester)
    return db_semester

@router.delete("/semesters/{semester_id}")
async def delete_semester(semester_id: UUID, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    result = await db.execute(select(Semester).where(Semester.institution_id == current_user.institution_id).where(Semester.id == semester_id))
    db_semester = result.scalars().first()
    if not db_semester:
        raise HTTPException(status_code=404, detail="Semester not found")
    await db.delete(db_semester)
    await db.commit()
    return {"message": "Semester deleted successfully"}

@router.put("/semesters/{semester_id}", response_model=SemesterResponse)
async def update_semester(semester_id: UUID, semester: SemesterCreate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    from app.models.core import Program
    result = await db.execute(select(Semester).where(Semester.institution_id == current_user.institution_id).where(Semester.id == semester_id))
    db_semester = result.scalars().first()
    if not db_semester:
        raise HTTPException(status_code=404, detail="Semester not found")
        
    prog_res = await db.execute(select(Program).where(Program.institution_id == current_user.institution_id).where(Program.id == semester.program_id))
    if not prog_res.scalars().first():
        raise HTTPException(status_code=400, detail="Program not found in your institution")
    
    for key, value in semester.model_dump(exclude={'institution_id'}).items():
        setattr(db_semester, key, value)
    
    await db.commit()
    await db.refresh(db_semester)
    return db_semester

# --- Sections ---

@router.get("/sections/", response_model=List[SectionResponse])
async def read_sections(skip: int = 0, limit: int = 100, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    from app.models.core import Program
    query = select(Section).where(Section.institution_id == current_user.institution_id).where(Section.deleted_at == None)
    
    role_val = str(getattr(current_user.role, 'value', current_user.role))
    if role_val in ["ADMIN", "DEPT_ADMIN"] and current_user.department_id:
        query = query.join(Semester, Section.semester_id == Semester.id).join(Program, Semester.program_id == Program.id).where(Program.department_id == current_user.department_id)
        
    result = await db.execute(query.offset(skip).limit(limit))
    return result.scalars().all()

@router.post("/sections/", response_model=SectionResponse)
async def create_section(section: SectionCreate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    from app.models.user import RoleEnum
    import uuid
    
    sem_res = await db.execute(select(Semester).where(Semester.institution_id == current_user.institution_id).where(Semester.id == section.semester_id))
    if not sem_res.scalars().first():
        raise HTTPException(status_code=400, detail="Semester not found in your institution")
    
    # Create the user account for this section (for student login)
    new_user = User(
        email=f"section_{uuid.uuid4().hex[:8]}@example.com",
        first_name=section.name,
        last_name="(Section)",
        role=RoleEnum.STUDENT,
        institution_id=current_user.institution_id,
        is_active=True
    )
    db.add(new_user)
    await db.flush() # get user ID
    
    db_section = Section(**section.model_dump(exclude={'institution_id'}), institution_id=current_user.institution_id, user_id=new_user.id)
    db.add(db_section)
    
    await db.commit()
    await db.refresh(db_section)
    return db_section

@router.delete("/sections/{section_id}")
async def delete_section(section_id: UUID, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    result = await db.execute(select(Section).where(Section.institution_id == current_user.institution_id).where(Section.id == section_id))
    db_section = result.scalars().first()
    if not db_section:
        raise HTTPException(status_code=404, detail="Section not found")
        
    if db_section.user_id:
        user_result = await db.execute(select(User).where(User.id == db_section.user_id))
        section_user = user_result.scalars().first()
        if section_user:
            from datetime import datetime
            section_user.deleted_at = datetime.utcnow()
            section_user.is_active = False
            
    await db.delete(db_section)
    await db.commit()
    return {"message": "Section deleted successfully"}

@router.put("/sections/{section_id}", response_model=SectionResponse)
async def update_section(section_id: UUID, section: SectionCreate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    result = await db.execute(select(Section).where(Section.institution_id == current_user.institution_id).where(Section.id == section_id))
    db_section = result.scalars().first()
    if not db_section:
        raise HTTPException(status_code=404, detail="Section not found")
        
    sem_res = await db.execute(select(Semester).where(Semester.institution_id == current_user.institution_id).where(Semester.id == section.semester_id))
    if not sem_res.scalars().first():
        raise HTTPException(status_code=400, detail="Semester not found in your institution")
    
    for key, value in section.model_dump(exclude={'institution_id'}).items():
        setattr(db_section, key, value)
    
    await db.commit()
    await db.refresh(db_section)
    return db_section
