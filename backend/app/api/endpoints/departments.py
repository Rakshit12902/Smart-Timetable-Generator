from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from typing import List
from uuid import UUID

from app.database import get_db
from app.models.user import User
from app.api.deps import get_current_active_user
from app.models.core import Department
from app.schemas.core import DepartmentCreate, DepartmentResponse

router = APIRouter()

@router.get("/", response_model=List[DepartmentResponse])
async def read_departments(skip: int = 0, limit: int = 100, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    result = await db.execute(select(Department).where(Department.institution_id == current_user.institution_id).where(Department.deleted_at == None).offset(skip).limit(limit))
    departments = result.scalars().all()
    return departments

@router.post("/", response_model=DepartmentResponse)
async def create_department(department: DepartmentCreate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    db_department = Department(**department.model_dump(), institution_id=current_user.institution_id)
    db.add(db_department)
    await db.commit()
    await db.refresh(db_department)
    return db_department

@router.delete("/{department_id}")
async def delete_department(department_id: UUID, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    result = await db.execute(select(Department).where(Department.institution_id == current_user.institution_id).where(Department.id == department_id))
    db_department = result.scalars().first()
    if not db_department:
        raise HTTPException(status_code=404, detail="Department not found")
    await db.delete(db_department)
    await db.commit()
    return {"message": "Department deleted successfully"}

@router.put("/{department_id}", response_model=DepartmentResponse)
async def update_department(department_id: UUID, department: DepartmentCreate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    result = await db.execute(select(Department).where(Department.institution_id == current_user.institution_id).where(Department.id == department_id))
    db_department = result.scalars().first()
    if not db_department:
        raise HTTPException(status_code=404, detail="Department not found")
    
    for key, value in department.model_dump().items():
        setattr(db_department, key, value)
    
    await db.commit()
    await db.refresh(db_department)
    return db_department

@router.get("/{department_id}", response_model=DepartmentResponse)
async def read_department(department_id: UUID, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    result = await db.execute(select(Department).where(Department.institution_id == current_user.institution_id).where(Department.id == department_id, Department.deleted_at == None))
    department = result.scalars().first()
    if department is None:
        raise HTTPException(status_code=404, detail="Department not found")
    return department
