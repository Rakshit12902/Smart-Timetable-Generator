from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import insert, delete
from typing import List
from uuid import UUID

from app.database import get_db
from app.models.user import User
from app.api.deps import get_current_active_user
from app.models.faculty import Faculty, faculty_subjects
from app.schemas.faculty import FacultyCreate, FacultyResponse

router = APIRouter()

@router.get("/", response_model=List[FacultyResponse])
async def read_faculty(skip: int = 0, limit: int = 100, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    result = await db.execute(select(Faculty).where(Faculty.institution_id == current_user.institution_id).where(Faculty.deleted_at == None).offset(skip).limit(limit))
    faculties = result.scalars().all()
    
    # Manually fetch subjects for each faculty for simplicity in this MVP
    for fac in faculties:
        subj_result = await db.execute(select(faculty_subjects.c.subject_id).where(faculty_subjects.c.faculty_id == fac.id))
        fac.subject_ids = subj_result.scalars().all()
        
    return faculties

@router.post("/", response_model=FacultyResponse)
async def create_faculty(faculty: FacultyCreate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    data = faculty.model_dump()
    subject_ids = data.pop('subject_ids', [])
    
    db_faculty = Faculty(**data)
    db.add(db_faculty)
    await db.commit()
    await db.refresh(db_faculty)
    
    if subject_ids:
        await db.execute(insert(faculty_subjects).values([{"faculty_id": db_faculty.id, "subject_id": sid} for sid in subject_ids]))
        await db.commit()
        
    db_faculty.subject_ids = subject_ids
    return db_faculty

@router.delete("/{faculty_id}")
async def delete_faculty(faculty_id: UUID, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    result = await db.execute(select(Faculty).where(Faculty.institution_id == current_user.institution_id).where(Faculty.id == faculty_id))
    db_faculty = result.scalars().first()
    if not db_faculty:
        raise HTTPException(status_code=404, detail="Faculty not found")
        
    await db.execute(delete(faculty_subjects).where(faculty_subjects.c.faculty_id == faculty_id))
    await db.delete(db_faculty)
    await db.commit()
    return {"message": "Faculty deleted successfully"}

@router.put("/{faculty_id}", response_model=FacultyResponse)
async def update_faculty(faculty_id: UUID, faculty: FacultyCreate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    result = await db.execute(select(Faculty).where(Faculty.institution_id == current_user.institution_id).where(Faculty.id == faculty_id))
    db_faculty = result.scalars().first()
    if not db_faculty:
        raise HTTPException(status_code=404, detail="Faculty not found")
    
    data = faculty.model_dump()
    subject_ids = data.pop('subject_ids', [])
    
    for key, value in data.items():
        setattr(db_faculty, key, value)
        
    # Update subjects
    await db.execute(delete(faculty_subjects).where(faculty_subjects.c.faculty_id == faculty_id))
    if subject_ids:
        await db.execute(insert(faculty_subjects).values([{"faculty_id": db_faculty.id, "subject_id": sid} for sid in subject_ids]))
    
    await db.commit()
    await db.refresh(db_faculty)
    db_faculty.subject_ids = subject_ids
    return db_faculty
