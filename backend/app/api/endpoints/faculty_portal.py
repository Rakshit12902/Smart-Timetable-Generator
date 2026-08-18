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
    role_val = str(getattr(current_user.role, 'value', current_user.role))
    if role_val not in ["FACULTY", "DEPT_ADMIN", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    
    result = await db.execute(select(Faculty).where(Faculty.user_id == current_user.id).where(Faculty.deleted_at == None))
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
                    if not room:
                        # Fallback to any active room
                        f_res = await db.execute(select(Room).where(Room.deleted_at == None))
                        room = f_res.scalars().first()
                    
                    next_class = {
                        "subject_name": sub.name if sub else "Unknown",
                        "section_name": sec.name if sec else "Unknown",
                        "room_name": room.room_number if room else "101",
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

@router.get("/me/workload")
async def get_my_workload(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    faculty = await get_current_faculty(db, current_user)
    
    # Get allocations
    alloc_result = await db.execute(select(CourseAllocation).where(CourseAllocation.faculty_id == faculty.id).where(CourseAllocation.deleted_at == None))
    allocs = alloc_result.scalars().all()
    alloc_ids = [a.id for a in allocs]
    
    entries = []
    if alloc_ids:
        tt_result = await db.execute(select(TimetableEntry).where(TimetableEntry.allocation_id.in_(alloc_ids)).where(TimetableEntry.deleted_at == None))
        entries = tt_result.scalars().all()
        
    total_hours = len(entries)
    max_hours = faculty.max_weekly_hours or 18
    min_hours = faculty.min_weekly_hours or 12
    max_daily = faculty.max_daily_hours or 4
    
    # Daily breakdown
    days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    daily_hours = {d: 0 for d in days}
    for e in entries:
        if e.day_of_week in daily_hours:
            daily_hours[e.day_of_week] += 1
            
    # Subject breakdown
    sub_ids = list(set(a.subject_id for a in allocs))
    subjects_map = {}
    if sub_ids:
        subj_result = await db.execute(select(Subject).where(Subject.id.in_(sub_ids)))
        for s in subj_result.scalars().all():
            subjects_map[s.id] = s
            
    subject_breakdown = []
    lecture_hours = 0
    practical_hours = 0
    for s_id, s_obj in subjects_map.items():
        s_alloc_ids = [a.id for a in allocs if a.subject_id == s_id]
        s_entries_count = len([e for e in entries if e.allocation_id in s_alloc_ids])
        is_lab = s_obj.type and s_obj.type.lower() in ['practical', 'lab', 'laboratory']
        if is_lab:
            practical_hours += s_entries_count
        else:
            lecture_hours += s_entries_count
            
        subject_breakdown.append({
            "subject_code": s_obj.code,
            "subject_name": s_obj.name,
            "type": s_obj.type,
            "credits": s_obj.credits,
            "weekly_hours": s_entries_count,
            "sections_count": len([a for a in allocs if a.subject_id == s_id])
        })
        
    # Free periods calculation (standard 30 hours week)
    free_periods = max(0, 30 - total_hours)
    
    return {
        "weekly_hours": total_hours,
        "max_weekly_hours": max_hours,
        "min_weekly_hours": min_hours,
        "max_daily_hours": max_daily,
        "total_classes": total_hours,
        "lecture_hours": lecture_hours,
        "practical_hours": practical_hours,
        "free_periods": free_periods,
        "daily_breakdown": daily_hours,
        "subject_breakdown": subject_breakdown,
        "utilization_pct": round(min(100.0, (total_hours / max_hours * 100.0) if max_hours > 0 else 0.0), 1)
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
        if not room:
            f_res = await db.execute(select(Room).where(Room.deleted_at == None))
            room = f_res.scalars().first()
        
        response.append({
            "id": str(e.id),
            "day": e.day_of_week,
            "start_time": e.start_time.strftime("%H:%M"),
            "end_time": e.end_time.strftime("%H:%M"),
            "subject_name": sub.name if sub else "Unknown",
            "subject_code": sub.code if sub else "",
            "section_name": sec.name if sec else "Unknown",
            "room_name": room.room_number if room else "101",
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

from app.models.faculty import FacultyAvailability

@router.get("/me/availability")
async def get_my_availability(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    faculty = await get_current_faculty(db, current_user)
    res = await db.execute(select(FacultyAvailability).where(FacultyAvailability.faculty_id == faculty.id).where(FacultyAvailability.deleted_at == None))
    avail_records = res.scalars().all()
    
    records_list = []
    for a in avail_records:
        records_list.append({
            "id": str(a.id),
            "day_of_week": a.day_of_week,
            "start_time": a.start_time.strftime("%H:%M") if a.start_time else "",
            "end_time": a.end_time.strftime("%H:%M") if a.end_time else ""
        })
    return {"faculty_id": str(faculty.id), "availability": records_list}

@router.post("/me/availability")
async def save_my_availability(data: Dict[str, Any], db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    faculty = await get_current_faculty(db, current_user)
    # Save preferences into FacultyPreference or availability matrix
    from app.models.faculty_preferences import FacultyPreference
    pref_res = await db.execute(select(FacultyPreference).where(FacultyPreference.institution_id == str(current_user.institution_id)).where(FacultyPreference.faculty_id == str(faculty.id)))
    pref = pref_res.scalars().first()
    
    matrix = data.get("availability", {})
    preferred_slots = []
    unpreferred_slots = []
    
    for day, slots in matrix.items():
        if isinstance(slots, dict):
            for slot, state in slots.items():
                start = slot.split(" - ")[0] if " - " in slot else slot
                if state == "preferred":
                    preferred_slots.append({"day": day, "start_time": start})
                elif state == "unavailable":
                    unpreferred_slots.append({"day": day, "start_time": start})
                    
    if pref:
        pref.preferred_slots = preferred_slots
        pref.unpreferred_slots = unpreferred_slots
    else:
        pref = FacultyPreference(
            institution_id=str(current_user.institution_id),
            faculty_id=str(faculty.id),
            preferred_slots=preferred_slots,
            unpreferred_slots=unpreferred_slots
        )
        db.add(pref)
        
    await db.commit()
    return {"message": "Availability updated successfully"}

