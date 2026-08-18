import uuid
import asyncio
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import delete, and_
from typing import List, Dict, Any, Optional
from pydantic import BaseModel
from uuid import UUID
from app.database import get_db
from app.models.user import User
from app.api.deps import get_current_active_user
from app.models.timetable import TimetableEntry
from app.models.scheduling import CourseAllocation
from app.models.core import Section, Department, Semester, Program
from app.models.faculty import Faculty
from app.models.faculty_preferences import FacultyPreference
from app.models.infrastructure import Subject, Room
from app.models.notification import Notification
from app.scheduler.engine import generate_timetable
from app.services.sms_service import SMSService
from app.scheduler.validation import validate_move

router = APIRouter()

class GenerateRequest(BaseModel):
    semester_id: Optional[UUID] = None
    section_id: Optional[UUID] = None
    solver_time_limit: Optional[int] = 120
    send_sms: Optional[bool] = False

class MoveValidateRequest(BaseModel):
    entry_id: str
    new_room_id: str
    new_day: str
    new_start_time: str
    new_end_time: str

class SwapDirectRequest(BaseModel):
    source_entry_id: str
    target_entry_id: str

@router.post("/generate")
async def trigger_generation(req: GenerateRequest, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    # 1. Fetch allocations scoped to department / semester / section
    alloc_query = select(CourseAllocation).where(CourseAllocation.deleted_at == None)
    if current_user.institution_id:
        alloc_query = alloc_query.where((CourseAllocation.institution_id == current_user.institution_id) | (CourseAllocation.institution_id == None))
    if current_user.department_id and not req.semester_id and not req.section_id:
        alloc_query = (
            alloc_query.join(Semester, CourseAllocation.semester_id == Semester.id)
            .join(Program, Semester.program_id == Program.id)
            .where(Program.department_id == current_user.department_id)
        )
    if req.semester_id:
        alloc_query = alloc_query.where(CourseAllocation.semester_id == req.semester_id)
    if req.section_id:
        alloc_query = alloc_query.where(CourseAllocation.section_id == req.section_id)
        
    allocations_result = await db.execute(alloc_query)
    allocations = allocations_result.scalars().all()
    
    # 2. Fetch rooms with fallback to shared institution rooms
    rooms_query = select(Room).where(Room.deleted_at == None)
    if current_user.department_id:
        dept_rooms_res = await db.execute(rooms_query.where(Room.department_id == current_user.department_id))
        rooms = dept_rooms_res.scalars().all()
        if not rooms:
            all_rooms_res = await db.execute(rooms_query)
            rooms = all_rooms_res.scalars().all()
    else:
        rooms_result = await db.execute(rooms_query)
        rooms = rooms_result.scalars().all()
    
    sections_result = await db.execute(select(Section).where(Section.deleted_at == None))
    sections = sections_result.scalars().all()
    
    if not allocations:
        raise HTTPException(
            status_code=400, 
            detail="No course allocations found to schedule. Please ensure subjects and faculty are assigned under Course Allocations before generating."
        )
    if not rooms:
        raise HTTPException(
            status_code=400, 
            detail="No rooms available in the institution to host classes. Please configure rooms under Infrastructure."
        )
        
    # Serialize for engine
    alloc_data = []
    for a in allocations:
        subject_result = await db.execute(select(Subject).where(Subject.id == a.subject_id))
        subject = subject_result.scalars().first()
        if subject:
            is_lab = bool(subject.type.lower() in ['practical', 'lab', 'laboratory'] or subject.practical_hours > 0)
            if is_lab:
                weekly_hours = subject.practical_hours if subject.practical_hours > 0 else getattr(subject, 'lab_block_size', 2)
            else:
                weekly_hours = (subject.lecture_hours or 0) + (subject.tutorial_hours or 0)
                if weekly_hours == 0:
                    weekly_hours = 1
        else:
            is_lab = False
            weekly_hours = 1
        alloc_data.append({
            "id": str(a.id),
            "faculty_id": str(a.faculty_id),
            "section_id": str(a.section_id),
            "subject_id": str(a.subject_id),
            "weekly_hours": weekly_hours,
            "is_lab": is_lab,
            "lab_block_size": getattr(subject, 'lab_block_size', 2) if is_lab else 1
        })
    room_data = [{"id": str(r.id), "capacity": r.capacity, "type": r.type, "building_name": r.building_name} for r in rooms]
    section_data = [{
        "id": str(s.id), 
        "student_strength": s.student_strength,
        "home_room_id": str(s.home_room_id) if s.home_room_id else None,
        "home_lab_room_id": str(s.home_lab_room_id) if s.home_lab_room_id else None
    } for s in sections]
    
    existing_schedules = []
    if req.semester_id or req.section_id:
        stmt = (
            select(TimetableEntry, CourseAllocation.faculty_id, CourseAllocation.section_id)
            .join(CourseAllocation, TimetableEntry.allocation_id == CourseAllocation.id)
            .where(TimetableEntry.deleted_at == None)
        )
        if req.semester_id:
            stmt = stmt.where(TimetableEntry.semester_id != req.semester_id)
            
        existing_result = await db.execute(stmt)
        for e, fac_id, sec_id in existing_result:
            if req.section_id and sec_id == req.section_id:
                continue
                
            existing_schedules.append({
                "faculty_id": str(fac_id),
                "room_id": str(e.room_id),
                "day_of_week": e.day_of_week,
                "start_time": e.start_time,
                "end_time": e.end_time
            })
    
    faculties_result = await db.execute(select(Faculty.id).where(Faculty.institution_id == current_user.institution_id))
    fac_ids = [str(fid) for fid in faculties_result.scalars().all()]
    prefs_result = await db.execute(select(FacultyPreference).where(FacultyPreference.faculty_id.in_(fac_ids)))
    preferences = prefs_result.scalars().all()
    pref_data = {
        str(p.faculty_id): {
            "max_daily_hours": p.max_daily_hours,
            "max_consecutive_hours": p.max_consecutive_hours,
            "preferred_slots": p.preferred_slots,
            "unpreferred_slots": p.unpreferred_slots
        } for p in preferences
    }
    dept_result = await db.execute(select(Department).where(Department.id == current_user.department_id))
    dept = dept_result.scalars().first()
    settings = dept.settings if dept else {}
    
    try:
        loop = asyncio.get_running_loop()
        results = await loop.run_in_executor(
            None,
            generate_timetable,
            alloc_data, 
            room_data, 
            section_data, 
            existing_schedules,
            pref_data,
            settings,
            req.solver_time_limit
        )
        
        # Clear existing timetable for this scope
        if req.section_id:
            del_allocs = await db.execute(select(CourseAllocation.id).where(CourseAllocation.section_id == req.section_id))
            del_alloc_ids = del_allocs.scalars().all()
            if del_alloc_ids:
                await db.execute(delete(TimetableEntry).where(TimetableEntry.allocation_id.in_(del_alloc_ids)))
        elif req.semester_id:
            await db.execute(delete(TimetableEntry).where(TimetableEntry.semester_id == req.semester_id))
        else:
            del_q = delete(TimetableEntry)
            if current_user.department_id:
                dept_allocs = await db.execute(
                    select(CourseAllocation.id)
                    .join(Semester, CourseAllocation.semester_id == Semester.id)
                    .join(Program, Semester.program_id == Program.id)
                    .where(Program.department_id == current_user.department_id)
                )
                alloc_ids = dept_allocs.scalars().all()
                if alloc_ids:
                    del_q = del_q.where(TimetableEntry.allocation_id.in_(alloc_ids))
            elif current_user.institution_id:
                del_q = del_q.where(TimetableEntry.institution_id == current_user.institution_id)
            await db.execute(del_q)
        
        # Save new entries
        for r in results:
            alloc_id = uuid.UUID(r["allocation_id"])
            actual_alloc = next((a for a in allocations if a.id == alloc_id), None)
            if not actual_alloc:
                continue
                
            entry = TimetableEntry(
                institution_id=current_user.institution_id, 
                semester_id=actual_alloc.semester_id,       
                allocation_id=alloc_id,
                room_id=uuid.UUID(r["room_id"]),
                day_of_week=r["day_of_week"],
                start_time=r["start_time"],
                end_time=r["end_time"]
            )
            db.add(entry)
            
        # Create a notification for all users
        notification = Notification(
            recipient_id="All",
            title="New Timetable Published",
            message="The administrator has published a new AI-generated timetable. Please check your dashboard for updates."
        )
        db.add(notification)
        
        from app.models.audit import AuditLog
        audit = AuditLog(
            user_id=str(current_user.id),
            user_name=f"{current_user.first_name} {current_user.last_name}",
            user_role=getattr(current_user.role, 'value', str(current_user.role)),
            department_name=dept.name if dept else "System",
            action="Generated AI Timetable",
            target_entity="Timetable"
        )
        db.add(audit)
            
        await db.commit()
        
        # Trigger SMS if requested
        if req.send_sms:
            context_name = "your program"
            if req.section_id:
                context_name = "your specific section"
            elif req.semester_id:
                context_name = "your semester"
            SMSService.send_timetable_alert(context_name=context_name)
        
        return {"message": "Timetable generated successfully", "entries_created": len(results)}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/validate-move")
async def validate_timetable_move(req: MoveValidateRequest, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    try:
        conflicts = await validate_move(
            db, 
            req.entry_id, 
            req.new_room_id, 
            req.new_day, 
            req.new_start_time
        )
        return {"valid": len(conflicts) == 0, "conflicts": conflicts}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.put("/move")
async def move_timetable_entry(req: MoveValidateRequest, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    try:
        entry_query = await db.execute(select(TimetableEntry).where(TimetableEntry.id == uuid.UUID(req.entry_id)))
        entry = entry_query.scalars().first()
        if not entry:
            raise HTTPException(status_code=404, detail="Entry not found")
            
        entry.room_id = uuid.UUID(req.new_room_id)
        entry.day_of_week = req.new_day
        from datetime import datetime
        entry.start_time = datetime.strptime(req.new_start_time, "%H:%M").time()
        entry.end_time = datetime.strptime(req.new_end_time, "%H:%M").time()
        
        await db.commit()
        return {"message": "Moved successfully"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.put("/swap-direct")
async def swap_direct(req: SwapDirectRequest, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    try:
        source_query = await db.execute(select(TimetableEntry).where(TimetableEntry.id == uuid.UUID(req.source_entry_id)))
        source_entry = source_query.scalars().first()
        
        target_query = await db.execute(select(TimetableEntry).where(TimetableEntry.id == uuid.UUID(req.target_entry_id)))
        target_entry = target_query.scalars().first()
        
        if not source_entry or not target_entry:
            raise HTTPException(status_code=404, detail="One or more entries not found")
            
        # Validate Source -> Target Slot
        source_conflicts = await validate_move(
            db=db,
            entry_id=str(source_entry.id),
            new_room_id=str(source_entry.room_id),
            new_day=target_entry.day_of_week,
            new_start_time=target_entry.start_time.strftime("%H:%M"),
            ignore_entry_id=str(target_entry.id)
        )
        
        # Validate Target -> Source Slot
        target_conflicts = await validate_move(
            db=db,
            entry_id=str(target_entry.id),
            new_room_id=str(target_entry.room_id),
            new_day=source_entry.day_of_week,
            new_start_time=source_entry.start_time.strftime("%H:%M"),
            ignore_entry_id=str(source_entry.id)
        )
        
        all_conflicts = source_conflicts + target_conflicts
        if all_conflicts:
            return {"valid": False, "conflicts": all_conflicts}
            
        # Perform swap (Times only)
        temp_day = source_entry.day_of_week
        temp_start = source_entry.start_time
        temp_end = source_entry.end_time
        
        source_entry.day_of_week = target_entry.day_of_week
        source_entry.start_time = target_entry.start_time
        source_entry.end_time = target_entry.end_time
        
        target_entry.day_of_week = temp_day
        target_entry.start_time = temp_start
        target_entry.end_time = temp_end
        
        await db.commit()
        return {"valid": True, "message": "Classes swapped successfully"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/faculty/{faculty_id}")
async def get_faculty_timetable(faculty_id: UUID, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    role_val = str(getattr(current_user.role, 'value', current_user.role))
    if role_val == "FACULTY":
        fac_res = await db.execute(select(Faculty).where(Faculty.id == faculty_id).where(Faculty.deleted_at == None))
        if not fac_res.scalars().first():
            raise HTTPException(status_code=404, detail="Faculty not found in institution")

    query = select(TimetableEntry).join(CourseAllocation, CourseAllocation.id == TimetableEntry.allocation_id)\
        .where(TimetableEntry.deleted_at == None, CourseAllocation.faculty_id == faculty_id)
    return await _format_timetable(query, db, current_user)

@router.get("/section/{section_id}")
async def get_section_timetable(section_id: UUID, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    role_val = str(getattr(current_user.role, 'value', current_user.role))
    if role_val == "STUDENT":
        sec_res = await db.execute(select(Section).where(Section.user_id == current_user.id).where(Section.deleted_at == None))
        my_sec = sec_res.scalars().first()
        if not my_sec or my_sec.id != section_id:
            raise HTTPException(status_code=403, detail="Not authorized to view other section timetables")

    query = select(TimetableEntry).join(CourseAllocation, CourseAllocation.id == TimetableEntry.allocation_id)\
        .where(TimetableEntry.deleted_at == None, CourseAllocation.section_id == section_id)
    return await _format_timetable(query, db, current_user)

@router.get("/room/{room_id}")
async def get_room_timetable(room_id: UUID, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    query = select(TimetableEntry).where(TimetableEntry.deleted_at == None, TimetableEntry.room_id == room_id)
    return await _format_timetable(query, db, current_user)

async def _format_timetable(query, db, current_user):
    entries_result = await db.execute(query)
    entries = entries_result.scalars().all()
    
    # Pre-fetch active rooms for fallback
    all_rooms_res = await db.execute(select(Room).where(Room.deleted_at == None))
    all_active_rooms = all_rooms_res.scalars().all()
    theory_pool = [r for r in all_active_rooms if r.type != 'Laboratory' and 'LAB' not in (r.room_number or '').upper()]
    lab_pool = [r for r in all_active_rooms if r.type == 'Laboratory' or 'LAB' in (r.room_number or '').upper()]
    if not theory_pool: theory_pool = all_active_rooms
    if not lab_pool: lab_pool = all_active_rooms

    result = []
    needs_commit = False
    for entry in entries:
        alloc_result = await db.execute(select(CourseAllocation).where(CourseAllocation.id == entry.allocation_id))
        alloc = alloc_result.scalars().first()
        if not alloc: continue
        
        subject_result = await db.execute(select(Subject).where(Subject.id == alloc.subject_id))
        subject = subject_result.scalars().first()
        
        faculty_result = await db.execute(select(Faculty).where(Faculty.id == alloc.faculty_id))
        faculty = faculty_result.scalars().first()
        
        room_result = await db.execute(select(Room).where(Room.id == entry.room_id))
        room = room_result.scalars().first()
        
        # Auto-healing fallback if room_id was orphaned due to re-import
        if not room and all_active_rooms:
            is_lab = bool(subject and ((subject.type and subject.type.lower() in ['lab', 'practical']) or ('lab' in subject.name.lower())))
            pool = lab_pool if is_lab else theory_pool
            if pool:
                room = pool[hash(str(alloc.section_id) + str(subject.name if subject else '')) % len(pool)]
                entry.room_id = room.id
                needs_commit = True
        
        section_result = await db.execute(select(Section).where(Section.id == alloc.section_id))
        section = section_result.scalars().first()
        
        result.append({
            "id": str(entry.id),
            "day_of_week": entry.day_of_week,
            "start_time": entry.start_time.strftime("%H:%M"),
            "end_time": entry.end_time.strftime("%H:%M"),
            "room": room.room_number if room else "Unknown",
            "subject": subject.name if subject else "Unknown",
            "faculty": f"{faculty.first_name} {faculty.last_name}" if faculty else "Unknown",
            "section": section.name if section else "Unknown",
            "faculty_id": str(faculty.id) if faculty else None,
            "section_id": str(section.id) if section else None,
            "semester_id": str(entry.semester_id) if entry.semester_id else None,
            "room_id": str(room.id) if room else None
        })

    if needs_commit:
        try:
            await db.commit()
        except Exception:
            pass

    return result

@router.get("/")
async def get_timetable(all: bool = False, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    query = select(TimetableEntry).where(TimetableEntry.deleted_at == None)
    
    role_val = str(getattr(current_user.role, 'value', current_user.role))
    if role_val == "FACULTY" and not all:
        fac_result = await db.execute(select(Faculty).where(Faculty.user_id == current_user.id))
        faculty_profile = fac_result.scalars().first()
        if faculty_profile:
            query = query.join(CourseAllocation, CourseAllocation.id == TimetableEntry.allocation_id).where(CourseAllocation.faculty_id == faculty_profile.id)
        else:
            return []
    elif role_val == "STUDENT" and not all:
        sec_result = await db.execute(select(Section).where(Section.user_id == current_user.id))
        section_profile = sec_result.scalars().first()
        if section_profile:
            query = query.join(CourseAllocation, CourseAllocation.id == TimetableEntry.allocation_id).where(CourseAllocation.section_id == section_profile.id)
        else:
            return []
    elif role_val in ["ADMIN", "DEPT_ADMIN"] and current_user.department_id:
        query = query.join(CourseAllocation, CourseAllocation.id == TimetableEntry.allocation_id)\
                     .join(Semester, CourseAllocation.semester_id == Semester.id)\
                     .join(Program, Semester.program_id == Program.id)\
                     .where(Program.department_id == current_user.department_id)

    return await _format_timetable(query, db, current_user)
