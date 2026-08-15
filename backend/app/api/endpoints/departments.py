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
    db_department = Department(**department.model_dump(exclude={'institution_id', 'hod_name'}), institution_id=current_user.institution_id)
    db.add(db_department)
    await db.flush() # flush to get db_department.id
    
    # Auto-provision DEPT_ADMIN user if hod is provided
    if department.hod:
        from app.models.user import RoleEnum
        import uuid
        
        # Check if user already exists
        existing_user_query = await db.execute(select(User).where(User.email == department.hod))
        existing_user = existing_user_query.scalars().first()
        
        if not existing_user:
            from app.core.security import get_password_hash
            name_parts = (department.hod_name or "HOD").split(" ", 1)
            f_name = name_parts[0]
            l_name = name_parts[1] if len(name_parts) > 1 else db_department.code
            
            new_dept_admin = User(
                email=department.hod,
                role=RoleEnum.DEPT_ADMIN,
                institution_id=current_user.institution_id,
                department_id=db_department.id,
                first_name=f_name,
                last_name=l_name,
                hashed_password=get_password_hash("password123"), # Default password as requested
                access_code=None,
            )
            db.add(new_dept_admin)
    
    from app.models.audit import AuditLog
    audit = AuditLog(
        user_id=str(current_user.id),
        user_name=f"{current_user.first_name} {current_user.last_name}",
        user_role=getattr(current_user.role, 'value', str(current_user.role)),
        department_name="System",
        action=f"Created Department: {db_department.name}",
        target_entity="Departments"
    )
    db.add(audit)
    
    await db.commit()
    await db.refresh(db_department)
    return db_department

@router.delete("/{department_id}")
async def delete_department(department_id: UUID, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    result = await db.execute(select(Department).where(Department.institution_id == current_user.institution_id).where(Department.id == department_id))
    db_department = result.scalars().first()
    if not db_department:
        raise HTTPException(status_code=404, detail="Department not found")
        
    from app.models.audit import AuditLog
    audit = AuditLog(
        user_id=str(current_user.id),
        user_name=f"{current_user.first_name} {current_user.last_name}",
        user_role=getattr(current_user.role, 'value', str(current_user.role)),
        department_name="System",
        action=f"Deleted Department: {db_department.name}",
        target_entity="Departments"
    )
    db.add(audit)
    
    await db.delete(db_department)
    await db.commit()
    return {"message": "Department deleted successfully"}

@router.put("/{department_id}", response_model=DepartmentResponse)
async def update_department(department_id: UUID, department: DepartmentCreate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    result = await db.execute(select(Department).where(Department.institution_id == current_user.institution_id).where(Department.id == department_id))
    db_department = result.scalars().first()
    if not db_department:
        raise HTTPException(status_code=404, detail="Department not found")
    
    for key, value in department.model_dump(exclude={'institution_id', 'hod_name'}).items():
        setattr(db_department, key, value)
        
    await db.flush() # Flush to ensure updates are ready
    
    # Auto-provision DEPT_ADMIN user if hod is provided
    if department.hod:
        from app.models.user import RoleEnum
        import uuid
        
        # Check if user already exists
        existing_user_query = await db.execute(select(User).where(User.email == department.hod))
        existing_user = existing_user_query.scalars().first()
        
        if not existing_user:
            from app.core.security import get_password_hash
            name_parts = (department.hod_name or "HOD").split(" ", 1)
            f_name = name_parts[0]
            l_name = name_parts[1] if len(name_parts) > 1 else db_department.code
            
            new_dept_admin = User(
                email=department.hod,
                role=RoleEnum.DEPT_ADMIN,
                institution_id=current_user.institution_id,
                department_id=db_department.id,
                first_name=f_name,
                last_name=l_name,
                hashed_password=get_password_hash("password123"), # Default password as requested
                access_code=None,
            )
            db.add(new_dept_admin)
        
    from app.models.audit import AuditLog
    audit = AuditLog(
        user_id=str(current_user.id),
        user_name=f"{current_user.first_name} {current_user.last_name}",
        user_role=getattr(current_user.role, 'value', str(current_user.role)),
        department_name="System",
        action=f"Updated Department: {db_department.name}",
        target_entity="Departments"
    )
    db.add(audit)
    
    await db.commit()
    await db.refresh(db_department)
    return db_department

@router.get("/{department_id}", response_model=DepartmentResponse)
async def read_department(department_id: UUID, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    result = await db.execute(select(Department).where(Department.institution_id == current_user.institution_id).where(Department.id == department_id, Department.deleted_at == None))
    department = result.scalars().first()
    if department is None:
        raise HTTPException(status_code=404, detail="Department not found")
        
    hod_name = None
    if department.hod:
        user_res = await db.execute(select(User).where(User.email == department.hod))
        hod_user = user_res.scalars().first()
        if hod_user:
            hod_name = f"{hod_user.first_name} {hod_user.last_name}"
            
    # We must construct the response to include hod_name
    return DepartmentResponse(
        id=department.id,
        name=department.name,
        code=department.code,
        hod=department.hod,
        settings=department.settings,
        institution_id=department.institution_id,
        created_at=department.created_at,
        updated_at=department.updated_at,
        hod_name=hod_name
    )

@router.get("/{department_id}/stats")
async def read_department_stats(department_id: UUID, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    from sqlalchemy import func
    from app.models.faculty import Faculty
    from app.models.core import Program
    from app.models.infrastructure import Room
    
    faculty_count = await db.execute(select(func.count(Faculty.id)).where(Faculty.department_id == department_id, Faculty.deleted_at == None))
    program_count = await db.execute(select(func.count(Program.id)).where(Program.department_id == department_id, Program.deleted_at == None))
    room_count = await db.execute(select(func.count(Room.id)).where(Room.department_id == department_id, Room.deleted_at == None))
    
    return {
        "faculty_count": faculty_count.scalar() or 0,
        "program_count": program_count.scalar() or 0,
        "room_count": room_count.scalar() or 0
    }
