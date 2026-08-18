from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import insert, delete
from typing import List
from uuid import UUID

from app.database import get_db
from app.models.user import User, RoleEnum
from app.api.deps import get_current_active_user
from app.models.faculty import Faculty, faculty_subjects
from app.schemas.faculty import FacultyCreate, FacultyResponse

router = APIRouter()

@router.get("/", response_model=List[FacultyResponse])
async def read_faculty(skip: int = 0, limit: int = 100, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    query = select(Faculty).where(Faculty.institution_id == current_user.institution_id).where(Faculty.deleted_at == None)
    role_val = str(getattr(current_user.role, 'value', current_user.role))
    if role_val in ["ADMIN", "DEPT_ADMIN"] and current_user.department_id:
        query = query.where(Faculty.department_id == current_user.department_id)
        
    result = await db.execute(query.offset(skip).limit(limit))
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
    
    # Check if email is provided
    email = data.get('email')
    
    db_faculty = Faculty(**data)
    
    if email:
        # Create a linked user
        new_user = User(
            email=email,
            first_name=db_faculty.first_name,
            last_name=db_faculty.last_name,
            role=RoleEnum.FACULTY,
            institution_id=current_user.institution_id,
            department_id=db_faculty.department_id
        )
        db.add(new_user)
        await db.commit()
        await db.refresh(new_user)
        db_faculty.user_id = new_user.id
        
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
    result = await db.execute(select(Faculty).where(Faculty.institution_id == current_user.institution_id).where(Faculty.id == faculty_id).where(Faculty.deleted_at == None))
    db_faculty = result.scalars().first()
    if not db_faculty:
        raise HTTPException(status_code=404, detail="Faculty not found")
        
    from datetime import datetime
    now = datetime.utcnow()
    db_faculty.deleted_at = now
    
    if db_faculty.user_id:
        user_result = await db.execute(select(User).where(User.id == db_faculty.user_id))
        linked_user = user_result.scalars().first()
        if linked_user:
            linked_user.is_active = False
            linked_user.deleted_at = now
            
    await db.execute(delete(faculty_subjects).where(faculty_subjects.c.faculty_id == faculty_id))
    await db.commit()
    return {"message": "Faculty deleted successfully"}

@router.put("/{faculty_id}", response_model=FacultyResponse)
async def update_faculty(faculty_id: UUID, faculty: FacultyCreate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    result = await db.execute(select(Faculty).where(Faculty.institution_id == current_user.institution_id).where(Faculty.id == faculty_id))
    db_faculty = result.scalars().first()
    if not db_faculty:
        raise HTTPException(status_code=404, detail="Faculty not found")
    
    data = faculty.model_dump(exclude_unset=True)
    subject_ids = data.pop('subject_ids', [])
    new_email = data.get('email')
    
    # Do not let frontend nullify user_id accidentally
    if 'user_id' in data and data['user_id'] is None:
        data.pop('user_id')
    
    for key, value in data.items():
        setattr(db_faculty, key, value)
        
    # Sync with User table
    if db_faculty.user_id:
        user_result = await db.execute(select(User).where(User.id == db_faculty.user_id))
        user_record = user_result.scalars().first()
        if user_record:
            user_record.email = new_email
            user_record.first_name = db_faculty.first_name
            user_record.last_name = db_faculty.last_name
    elif new_email:
        # Create a linked user if one didn't exist
        new_user = User(
            email=new_email,
            first_name=db_faculty.first_name,
            last_name=db_faculty.last_name,
            role=RoleEnum.FACULTY,
            institution_id=current_user.institution_id,
            department_id=db_faculty.department_id
        )
        db.add(new_user)
        await db.flush()
        db_faculty.user_id = new_user.id
        
    # Update subjects
    await db.execute(delete(faculty_subjects).where(faculty_subjects.c.faculty_id == faculty_id))
    if subject_ids:
        await db.execute(insert(faculty_subjects).values([{"faculty_id": db_faculty.id, "subject_id": sid} for sid in subject_ids]))
    
    await db.commit()
    await db.refresh(db_faculty)
    db_faculty.subject_ids = subject_ids
    return db_faculty
