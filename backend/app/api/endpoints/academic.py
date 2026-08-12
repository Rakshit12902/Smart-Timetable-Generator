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
    result = await db.execute(select(Semester).where(Semester.institution_id == current_user.institution_id).where(Semester.deleted_at == None).offset(skip).limit(limit))
    return result.scalars().all()

@router.post("/semesters/", response_model=SemesterResponse)
async def create_semester(semester: SemesterCreate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    db_semester = Semester(**semester.model_dump(), institution_id=current_user.institution_id)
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
    result = await db.execute(select(Semester).where(Semester.institution_id == current_user.institution_id).where(Semester.id == semester_id))
    db_semester = result.scalars().first()
    if not db_semester:
        raise HTTPException(status_code=404, detail="Semester not found")
    
    for key, value in semester.model_dump().items():
        setattr(db_semester, key, value)
    
    await db.commit()
    await db.refresh(db_semester)
    return db_semester

# --- Sections ---

@router.get("/sections/", response_model=List[SectionResponse])
async def read_sections(skip: int = 0, limit: int = 100, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    result = await db.execute(select(Section).where(Section.institution_id == current_user.institution_id).where(Section.deleted_at == None).offset(skip).limit(limit))
    return result.scalars().all()

@router.post("/sections/", response_model=SectionResponse)
async def create_section(section: SectionCreate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    db_section = Section(**section.model_dump(), institution_id=current_user.institution_id)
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
    await db.delete(db_section)
    await db.commit()
    return {"message": "Section deleted successfully"}

@router.put("/sections/{section_id}", response_model=SectionResponse)
async def update_section(section_id: UUID, section: SectionCreate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    result = await db.execute(select(Section).where(Section.institution_id == current_user.institution_id).where(Section.id == section_id))
    db_section = result.scalars().first()
    if not db_section:
        raise HTTPException(status_code=404, detail="Section not found")
    
    for key, value in section.model_dump().items():
        setattr(db_section, key, value)
    
    await db.commit()
    await db.refresh(db_section)
    return db_section
