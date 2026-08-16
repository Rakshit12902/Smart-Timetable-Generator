from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import joinedload
from typing import List, Dict, Any
from datetime import datetime
from uuid import UUID

from app.database import get_db
from app.models.user import User
from app.api.deps import get_current_active_user
from app.models.faculty import Faculty, faculty_subjects
from app.models.timetable import TimetableEntry
from app.models.scheduling import CourseAllocation
from app.models.infrastructure import Subject, Room
from app.models.core import Section, Department

router = APIRouter()

async def get_current_faculty(db: AsyncSession, current_user: User) -> Faculty:
    if current_user.role.value not in ["FACULTY", "DEPT_ADMIN", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    
    result = await db.execute(select(Faculty).where(Faculty.user_id == current_user.id))
    faculty = result.scalars().first()
    
    if not faculty:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Faculty profile not found for this user")
    return faculty

@router.get("/me/dashboard")
async def get_my_dashboard(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    faculty = await get_current_faculty(db, current_user)
    
    # Get Department name
    dept_name = "Unknown Department"
    if faculty.department_id:
        dept_result = await db.execute(select(Department).where(Department.id == faculty.department_id))
        dept = dept_result.scalars().first()
        if dept: dept_name = dept.name
        
    # Get allocations
    alloc_result = await db.execute(select(CourseAllocation).where(CourseAllocation.faculty_id == faculty.id).where(CourseAllocation.deleted_at == None))
    allocs = alloc_result.scalars().all()
    alloc_ids = [a.id for a in allocs]
    
    # Get Timetable Entries
    today = datetime.now()
    days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    today_day_str = days[today.weekday()]
    
    tt_result = await db.execute(select(TimetableEntry).where(TimetableEntry.allocation_id.in_(alloc_ids)).where(TimetableEntry.deleted_at == None))
    entries = tt_result.scalars().all()
    
    today_classes = [e for e in entries if e.day_of_week == today_day_str]
    
    # Calculate Weekly Hours (Total entries)
    weekly_hours = len(entries)
    
    # Assigned Subjects (distinct subject_ids in allocations)
    assigned_subject_ids = set(a.subject_id for a in allocs)
    
    # Calculate Free Periods (assume 6 periods a day, 5 days = 30 total periods)
    # This is a mock calculation based on a standard 30 period week
    free_periods = max(0, 30 - weekly_hours)
    
    # Find next class
    next_class = None
    if today_classes:
        # Sort by start_time
        today_classes.sort(key=lambda x: x.start_time)
        current_time = today.time()
        for c in today_classes:
            if c.start_time > current_time:
                # Find details
                alloc = next((a for a in allocs if a.id == c.allocation_id), None)
                if alloc:
                    sub_result = await db.execute(select(Subject).where(Subject.id == alloc.subject_id))
                    sec_result = await db.execute(select(Section).where(Section.id == alloc.section_id))
                    room_result = await db.execute(select(Room).where(Room.id == c.room_id))
                    sub = sub_result.scalars().first()
                    sec = sec_result.scalars().first()
                    room = room_result.scalars().first()
                    
                    next_class = {
                        "subject_name": sub.name if sub else "Unknown",
                        "section_name": sec.name if sec else "Unknown",
                        "room_name": room.room_number if room else "Unknown",
                        "start_time": c.start_time.strftime("%H:%M"),
                        "end_time": c.end_time.strftime("%H:%M"),
                        "type": sub.type if sub else "Theory",
                        "students_count": sec.student_strength if sec else 0
                    }
                break

    return {
        "faculty": {
            "name": f"{faculty.first_name} {faculty.last_name}",
            "designation": faculty.designation or "Faculty",
            "department": dept_name
        },
        "stats": {
            "today_classes": len(today_classes),
            "weekly_hours": weekly_hours,
            "assigned_subjects": len(assigned_subject_ids),
            "free_periods": free_periods
        },
        "next_class": next_class
    }

@router.get("/me/subjects")
async def get_my_subjects(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    faculty = await get_current_faculty(db, current_user)
    
    alloc_result = await db.execute(select(CourseAllocation).where(CourseAllocation.faculty_id == faculty.id).where(CourseAllocation.deleted_at == None))
    allocs = alloc_result.scalars().all()
    sub_ids = list(set(a.subject_id for a in allocs))
    
    if not sub_ids:
        return []
        
    subj_result = await db.execute(select(Subject).where(Subject.id.in_(sub_ids)))
    subjects = subj_result.scalars().all()
    
    response = []
    for s in subjects:
        # Count sections taught for this subject
        secs_taught = len([a for a in allocs if a.subject_id == s.id])
        response.append({
            "id": str(s.id),
            "code": s.code,
            "name": s.name,
            "type": s.type,
            "credits": s.credits,
            "lecture_hours": s.lecture_hours,
            "practical_hours": s.practical_hours,
            "sections_count": secs_taught
        })
    return response

@router.get("/me/sections")
async def get_my_sections(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    faculty = await get_current_faculty(db, current_user)
    
    alloc_result = await db.execute(select(CourseAllocation).where(CourseAllocation.faculty_id == faculty.id).where(CourseAllocation.deleted_at == None))
    allocs = alloc_result.scalars().all()
    sec_ids = list(set(a.section_id for a in allocs))
    
    if not sec_ids:
        return []
        
    sec_result = await db.execute(select(Section).where(Section.id.in_(sec_ids)))
    sections = sec_result.scalars().all()
    
    response = []
    for s in sections:
        subs_taught = len([a for a in allocs if a.section_id == s.id])
        response.append({
            "id": str(s.id),
            "name": s.name,
            "semester_id": str(s.semester_id),
            "student_strength": s.student_strength,
            "subjects_taught_count": subs_taught
        })
    return response

@router.get("/me/schedule")
async def get_my_schedule(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    faculty = await get_current_faculty(db, current_user)
    
    alloc_result = await db.execute(select(CourseAllocation).where(CourseAllocation.faculty_id == faculty.id).where(CourseAllocation.deleted_at == None))
    allocs = alloc_result.scalars().all()
    alloc_ids = [a.id for a in allocs]
    
    if not alloc_ids:
        return []
        
    tt_result = await db.execute(select(TimetableEntry).where(TimetableEntry.allocation_id.in_(alloc_ids)).where(TimetableEntry.deleted_at == None))
    entries = tt_result.scalars().all()
    
    response = []
    for e in entries:
        # Find allocation
        alloc = next((a for a in allocs if a.id == e.allocation_id), None)
        if not alloc: continue
        
        sub_result = await db.execute(select(Subject).where(Subject.id == alloc.subject_id))
        sec_result = await db.execute(select(Section).where(Section.id == alloc.section_id))
        room_result = await db.execute(select(Room).where(Room.id == e.room_id))
        
        sub = sub_result.scalars().first()
        sec = sec_result.scalars().first()
        room = room_result.scalars().first()
        
        response.append({
            "id": str(e.id),
            "day": e.day_of_week,
            "start_time": e.start_time.strftime("%H:%M"),
            "end_time": e.end_time.strftime("%H:%M"),
            "subject_name": sub.name if sub else "Unknown",
            "subject_code": sub.code if sub else "",
            "section_name": sec.name if sec else "Unknown",
            "room_name": room.room_number if room else "Unknown",
            "type": sub.type if sub else "Theory"
        })
        
    return response

from pydantic import BaseModel
from typing import Optional

class ProfileUpdate(BaseModel):
    phone: Optional[str] = None
    highest_qualification: Optional[str] = None
    specializations: Optional[List[str]] = None

@router.get("/me/profile")
async def get_my_profile(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    faculty = await get_current_faculty(db, current_user)
    
    dept_name = "Unknown Department"
    if faculty.department_id:
        dept_result = await db.execute(select(Department).where(Department.id == faculty.department_id))
        dept = dept_result.scalars().first()
        if dept: dept_name = dept.name

    specs = []
    if faculty.specialization:
        specs = [s.strip() for s in faculty.specialization.split(',') if s.strip()]

    return {
        "id": str(faculty.id),
        "employee_code": faculty.employee_code,
        "name": f"{faculty.first_name} {faculty.last_name}",
        "email": faculty.email,
        "phone": faculty.phone,
        "designation": faculty.designation,
        "department": dept_name,
        "joining_date": faculty.created_at.strftime("%Y-%m-%d") if faculty.created_at else None,
        "highest_qualification": faculty.highest_qualification,
        "specializations": specs
    }

@router.put("/me/profile")
async def update_my_profile(profile_data: ProfileUpdate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    faculty = await get_current_faculty(db, current_user)
    
    if profile_data.phone is not None:
        faculty.phone = profile_data.phone
    if profile_data.highest_qualification is not None:
        faculty.highest_qualification = profile_data.highest_qualification
    if profile_data.specializations is not None:
        faculty.specialization = ",".join(profile_data.specializations)
        
    await db.commit()
    return {"message": "Profile updated successfully"}

