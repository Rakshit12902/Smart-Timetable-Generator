from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from typing import List
from uuid import UUID

from app.database import get_db
from app.models.user import User
from app.api.deps import get_current_active_user
from app.models.infrastructure import Subject
from app.schemas.infrastructure import SubjectCreate, SubjectResponse

router = APIRouter()

from typing import List, Optional

@router.get("/", response_model=List[SubjectResponse])
async def read_subjects(program_id: Optional[UUID] = None, skip: int = 0, limit: int = 100, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    query = select(Subject).where(Subject.institution_id == current_user.institution_id).where(Subject.deleted_at == None)
    role_val = str(getattr(current_user.role, 'value', current_user.role))
    if role_val in ["ADMIN", "DEPT_ADMIN"] and current_user.department_id:
        query = query.where(Subject.department_id == current_user.department_id)
        
    if program_id:
        query = query.where(Subject.program_id == program_id)
        
    result = await db.execute(query.offset(skip).limit(limit))
    return result.scalars().all()

@router.post("/", response_model=SubjectResponse)
async def create_subject(subject: SubjectCreate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    data = subject.model_dump(exclude={'institution_id'})
    data['institution_id'] = current_user.institution_id
    if not data.get('department_id') and current_user.department_id:
        data['department_id'] = current_user.department_id
    db_subject = Subject(**data)
    db.add(db_subject)
    await db.commit()
    await db.refresh(db_subject)
    return db_subject

@router.delete("/{subject_id}")
async def delete_subject(subject_id: UUID, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    result = await db.execute(select(Subject).where(Subject.institution_id == current_user.institution_id).where(Subject.id == subject_id))
    db_subject = result.scalars().first()
    if not db_subject:
        raise HTTPException(status_code=404, detail="Subject not found")
    await db.delete(db_subject)
    await db.commit()
    return {"message": "Subject deleted successfully"}

@router.put("/{subject_id}", response_model=SubjectResponse)
async def update_subject(subject_id: UUID, subject: SubjectCreate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    result = await db.execute(select(Subject).where(Subject.institution_id == current_user.institution_id).where(Subject.id == subject_id))
    db_subject = result.scalars().first()
    if not db_subject:
        raise HTTPException(status_code=404, detail="Subject not found")
    
    for key, value in subject.model_dump(exclude={'institution_id'}).items():
        setattr(db_subject, key, value)
    
    await db.commit()
    await db.refresh(db_subject)
    return db_subject
