from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from typing import List
from uuid import UUID

from app.database import get_db
from app.models.user import User
from app.api.deps import get_current_active_user
from app.models.scheduling import CourseAllocation
from app.schemas.scheduling import CourseAllocationCreate, CourseAllocationResponse, CourseAllocationBulkCreate
from app.models.core import Section

router = APIRouter()

@router.post("/bulk", response_model=List[CourseAllocationResponse])
async def create_bulk_allocations(bulk: CourseAllocationBulkCreate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    from app.models.faculty import Faculty
    from app.models.infrastructure import Subject
    
    # Verify faculty belongs to current institution
    fac_res = await db.execute(select(Faculty).where(Faculty.institution_id == current_user.institution_id).where(Faculty.id == bulk.faculty_id).where(Faculty.deleted_at == None))
    if not fac_res.scalars().first():
        raise HTTPException(status_code=400, detail="Faculty not found in your institution")

    allocations = []
    
    # We need the semester_id for each section_id
    for sec_id in bulk.section_ids:
        sec_result = await db.execute(select(Section).where(Section.institution_id == current_user.institution_id).where(Section.id == sec_id).where(Section.deleted_at == None))
        section = sec_result.scalars().first()
        if not section:
            continue
            
        for sub_id in bulk.subject_ids:
            sub_result = await db.execute(select(Subject).where(Subject.institution_id == current_user.institution_id).where(Subject.id == sub_id).where(Subject.deleted_at == None))
            subject = sub_result.scalars().first()
            if not subject:
                continue

            db_allocation = CourseAllocation(
                institution_id=current_user.institution_id,
                faculty_id=bulk.faculty_id,
                subject_id=sub_id,
                section_id=sec_id,
                semester_id=section.semester_id
            )
            db.add(db_allocation)
            allocations.append(db_allocation)
            
    await db.commit()
    for a in allocations:
        await db.refresh(a)
        
    return allocations

@router.get("/", response_model=List[CourseAllocationResponse])
async def read_course_allocations(skip: int = 0, limit: int = 100, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    from app.models.core import Semester, Program
    query = select(CourseAllocation).where(CourseAllocation.institution_id == current_user.institution_id).where(CourseAllocation.deleted_at == None)
    
    role_val = str(getattr(current_user.role, 'value', current_user.role))
    if role_val in ["ADMIN", "DEPT_ADMIN"] and current_user.department_id:
        query = query.join(Semester, CourseAllocation.semester_id == Semester.id).join(Program, Semester.program_id == Program.id).where(Program.department_id == current_user.department_id)
    elif role_val == "STUDENT":
        sec_result = await db.execute(select(Section).where(Section.user_id == current_user.id))
        section = sec_result.scalars().first()
        if section:
            query = query.where(CourseAllocation.section_id == section.id)
        else:
            return []
            
    result = await db.execute(query.offset(skip).limit(limit))
    return result.scalars().all()

@router.post("/", response_model=CourseAllocationResponse)
async def create_course_allocation(allocation: CourseAllocationCreate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    from app.models.faculty import Faculty
    from app.models.infrastructure import Subject
    
    # Verify FK ownership
    fac_res = await db.execute(select(Faculty).where(Faculty.institution_id == current_user.institution_id).where(Faculty.id == allocation.faculty_id).where(Faculty.deleted_at == None))
    if not fac_res.scalars().first():
        raise HTTPException(status_code=400, detail="Faculty not found in your institution")
        
    sec_res = await db.execute(select(Section).where(Section.institution_id == current_user.institution_id).where(Section.id == allocation.section_id).where(Section.deleted_at == None))
    if not sec_res.scalars().first():
        raise HTTPException(status_code=400, detail="Section not found in your institution")
        
    sub_res = await db.execute(select(Subject).where(Subject.institution_id == current_user.institution_id).where(Subject.id == allocation.subject_id).where(Subject.deleted_at == None))
    if not sub_res.scalars().first():
        raise HTTPException(status_code=400, detail="Subject not found in your institution")

    db_allocation = CourseAllocation(**allocation.model_dump(exclude={'institution_id'}), institution_id=current_user.institution_id)
    db.add(db_allocation)
    await db.commit()
    await db.refresh(db_allocation)
    return db_allocation

@router.delete("/{allocation_id}")
async def delete_course_allocation(allocation_id: UUID, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    result = await db.execute(select(CourseAllocation).where(CourseAllocation.institution_id == current_user.institution_id).where(CourseAllocation.id == allocation_id))
    db_allocation = result.scalars().first()
    if not db_allocation:
        raise HTTPException(status_code=404, detail="Course allocation not found")
    await db.delete(db_allocation)
    await db.commit()
    return {"message": "Course allocation deleted successfully"}

@router.put("/{allocation_id}", response_model=CourseAllocationResponse)
async def update_course_allocation(allocation_id: UUID, allocation: CourseAllocationCreate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    result = await db.execute(select(CourseAllocation).where(CourseAllocation.institution_id == current_user.institution_id).where(CourseAllocation.id == allocation_id))
    db_allocation = result.scalars().first()
    if not db_allocation:
        raise HTTPException(status_code=404, detail="Course allocation not found")
    
    for key, value in allocation.model_dump().items():
        setattr(db_allocation, key, value)
    
    await db.commit()
    await db.refresh(db_allocation)
    return db_allocation
