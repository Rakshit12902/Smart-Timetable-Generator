from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import func
from typing import List, Dict, Any

from app.database import get_db
from app.models.user import User
from app.api.deps import get_current_active_user
from app.models.timetable import TimetableEntry, SwapRequest
from app.models.scheduling import CourseAllocation
from app.models.faculty import Faculty
from app.models.infrastructure import Room, Subject
from app.models.core import Section

router = APIRouter()

@router.get("/")
async def get_analytics(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    # 1. Fetch Summary Stats
    total_rooms_query = await db.execute(select(func.count(Room.id)).where(Room.institution_id == current_user.institution_id).where(Room.deleted_at == None))
    total_rooms = total_rooms_query.scalar() or 0
    
    total_faculty_query = await db.execute(select(func.count(Faculty.id)).where(Faculty.institution_id == current_user.institution_id).where(Faculty.deleted_at == None))
    total_faculty = total_faculty_query.scalar() or 0
    
    total_classes_query = await db.execute(
        select(func.count(TimetableEntry.id))
        .where(TimetableEntry.institution_id == current_user.institution_id)
        .where(TimetableEntry.deleted_at == None)
    )
    total_classes = total_classes_query.scalar() or 0
    
    pending_swaps_query = await db.execute(
        select(func.count(SwapRequest.id))
        .join(TimetableEntry, SwapRequest.source_entry_id == TimetableEntry.id)
        .where(TimetableEntry.institution_id == current_user.institution_id)
        .where(SwapRequest.status == "PENDING")
    )
    pending_swaps = pending_swaps_query.scalar() or 0

    # 2. Room Occupancy
    rooms_query = await db.execute(select(Room).where(Room.institution_id == current_user.institution_id).where(Room.deleted_at == None))
    rooms = rooms_query.scalars().all()
    
    room_occupancy = []
    # Assuming 5 days a week, 8 slots a day = 40 possible slots per room
    max_slots_per_week = 40
    
    for room in rooms:
        # Count entries for this room
        room_entries_query = await db.execute(
            select(func.count(TimetableEntry.id))
            .where(TimetableEntry.room_id == room.id)
            .where(TimetableEntry.deleted_at == None)
        )
        used_slots = room_entries_query.scalar() or 0
        occupancy_percentage = min(100, round((used_slots / max_slots_per_week) * 100))
        
        room_occupancy.append({
            "room_name": f"{room.room_number} ({room.type})",
            "room_type": room.type,
            "capacity": room.capacity,
            "occupancy": occupancy_percentage,
            "used_slots": used_slots
        })
        
    # Sort rooms by occupancy (descending)
    room_occupancy.sort(key=lambda x: x["occupancy"], reverse=True)

    # 3. Faculty Workload
    faculty_query = await db.execute(select(Faculty).where(Faculty.institution_id == current_user.institution_id).where(Faculty.deleted_at == None))
    faculty_list = faculty_query.scalars().all()
    
    faculty_workload = []
    for fac in faculty_list:
        # Get allocations for this faculty
        allocs_query = await db.execute(
            select(CourseAllocation.id)
            .where(CourseAllocation.faculty_id == fac.id)
            .where(CourseAllocation.deleted_at == None)
        )
        alloc_ids = allocs_query.scalars().all()
        
        if not alloc_ids:
            continue
            
        # Count timetable entries for these allocations
        entries_query = await db.execute(
            select(func.count(TimetableEntry.id))
            .where(TimetableEntry.allocation_id.in_(alloc_ids))
            .where(TimetableEntry.deleted_at == None)
        )
        total_hours = entries_query.scalar() or 0
        
        faculty_workload.append({
            "faculty_name": f"{fac.first_name} {fac.last_name}",
            "hours": total_hours,
            "department_id": str(fac.department_id)
        })
        
    # Sort faculty by workload (descending)
    faculty_workload.sort(key=lambda x: x["hours"], reverse=True)

    return {
        "summary": {
            "total_rooms": total_rooms,
            "total_faculty": total_faculty,
            "total_classes": total_classes,
            "pending_swaps": pending_swaps
        },
        "room_occupancy": room_occupancy,
        "faculty_workload": faculty_workload
    }

from app.models.core import Department
from datetime import datetime, timedelta

@router.get("/superadmin/stats")
async def get_superadmin_stats(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    role_val = getattr(current_user.role, 'value', current_user.role)
    role_str = str(current_user.role)
    role_type = str(type(current_user.role))
    print(f"DEBUG: get_superadmin_stats hit. User={current_user.email}, role={current_user.role}, role_val={role_val}, role_str={role_str}, type={role_type}")
    
    if str(role_val) != "SUPER_ADMIN":
        from fastapi import HTTPException
        raise HTTPException(status_code=403, detail=f"Not authorized. Role was {role_val} type {role_type}")
        
    total_depts_query = await db.execute(select(func.count(Department.id)).where(Department.institution_id == current_user.institution_id).where(Department.deleted_at == None))
    total_departments = total_depts_query.scalar() or 0
    
    # Active departments are those that have an HOD assigned
    active_depts_query = await db.execute(select(func.count(Department.id)).where(Department.institution_id == current_user.institution_id).where(Department.hod != None).where(Department.hod != '').where(Department.deleted_at == None))
    active = active_depts_query.scalar() or 0
    
    # Setup Pending are departments without an HOD assigned
    setup_pending = total_departments - active
    
    # Since we removed the concept of 'Inactive' departments from the DB, we'll set it to 0.
    inactive = 0
    
    from app.models.user import RoleEnum
    dept_admins_query = await db.execute(select(func.count(User.id)).where(User.institution_id == current_user.institution_id).where(User.role.in_([RoleEnum.DEPT_ADMIN, RoleEnum.ADMIN])).where(User.deleted_at == None))
    department_admins = dept_admins_query.scalar() or 0
    
    return {
        "totalDepartments": total_departments,
        "active": active,
        "inactive": inactive,
        "departmentAdmins": department_admins,
        "setupPending": setup_pending
    }

@router.get("/superadmin/recent-activity")
async def get_superadmin_recent_activity(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    role_val = getattr(current_user.role, 'value', current_user.role)
    if str(role_val) != "SUPER_ADMIN":
        from fastapi import HTTPException
        raise HTTPException(status_code=403, detail=f"Not authorized. Role was {role_val}")
        
    # We will simulate recent activity based on recently updated departments for now
    depts_query = await db.execute(select(Department).where(Department.institution_id == current_user.institution_id).order_by(Department.updated_at.desc()).limit(5))
    depts = depts_query.scalars().all()
    
    activity = []
    for idx, d in enumerate(depts):
        time_diff = datetime.utcnow() - (d.updated_at or d.created_at or datetime.utcnow())
        
        # Format time ago
        if time_diff.total_seconds() < 3600:
            time_str = f"{int(time_diff.total_seconds() / 60)} mins ago"
        elif time_diff.total_seconds() < 86400:
            time_str = f"{int(time_diff.total_seconds() / 3600)} hours ago"
        else:
            time_str = f"{int(time_diff.total_seconds() / 86400)} days ago"
            
        activity.append({
            "id": str(d.id),
            "dept": d.code,
            "action": "Updated" if d.updated_at and d.updated_at != d.created_at else "Created",
            "time": time_str,
            "type": "update" if d.updated_at and d.updated_at != d.created_at else "create"
        })
        
    return activity

from app.models.audit import AuditLog

@router.get("/audit-logs")
async def get_audit_logs(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    role_val = str(getattr(current_user.role, 'value', current_user.role))
    if role_val not in ["SUPER_ADMIN", "ADMIN", "DEPT_ADMIN"]:
        from fastapi import HTTPException
        raise HTTPException(status_code=403, detail="Not authorized")
        
    logs_query = await db.execute(
        select(AuditLog)
        .where((AuditLog.institution_id == current_user.institution_id) | (AuditLog.institution_id == None))
        .order_by(AuditLog.created_at.desc())
        .limit(100)
    )
    logs = logs_query.scalars().all()
    
    response = []
    for log in logs:
        time_str = log.created_at.strftime("%d %b %Y, %I:%M %p")
        response.append({
            "id": log.id,
            "user": log.user_name,
            "role": log.user_role,
            "dept": log.department_name or "System",
            "action": log.action,
            "target": log.target_entity,
            "time": time_str
        })
    return response

@router.delete("/audit-logs/{log_id}")
async def delete_audit_log(log_id: int, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    role_val = str(getattr(current_user.role, 'value', current_user.role))
    if role_val not in ["SUPER_ADMIN", "ADMIN", "DEPT_ADMIN"]:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    result = await db.execute(select(AuditLog).where(AuditLog.id == log_id))
    log_item = result.scalars().first()
    if not log_item:
        raise HTTPException(status_code=404, detail="Audit log not found")
        
    await db.delete(log_item)
    await db.commit()
    return {"message": "Audit log deleted successfully"}

@router.delete("/audit-logs")
async def clear_all_audit_logs(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    role_val = str(getattr(current_user.role, 'value', current_user.role))
    if role_val not in ["SUPER_ADMIN", "ADMIN", "DEPT_ADMIN"]:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    from sqlalchemy import delete
    q = delete(AuditLog)
    if role_val in ["ADMIN", "DEPT_ADMIN"] and current_user.department_id:
        # Dept admin can only clear their department's logs
        from app.models.core import Department
        d_res = await db.execute(select(Department.name).where(Department.id == current_user.department_id))
        d_name = d_res.scalar()
        if d_name:
            q = q.where(AuditLog.department_name == d_name)
    elif role_val == "SUPER_ADMIN":
        # Super admin can clear all logs for institution
        if current_user.institution_id:
            q = q.where((AuditLog.institution_id == current_user.institution_id) | (AuditLog.institution_id == None))
            
    await db.execute(q)
    await db.commit()
    return {"message": "Audit logs cleared successfully"}

@router.get("/admin/stats")
async def get_admin_stats(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    role_val = getattr(current_user.role, 'value', current_user.role)
    if str(role_val) not in ["ADMIN", "DEPT_ADMIN"]:
        from fastapi import HTTPException
        raise HTTPException(status_code=403, detail="Not authorized")
    
    if not current_user.department_id:
        return {"faculty": 0, "subjects": 0, "sections": 0, "rooms": 0, "labs": 0, "activeTimetables": 0, "draftTimetables": 0, "hardConflicts": 0, "softConflicts": 0}

    from app.models.faculty import Faculty
    from app.models.infrastructure import Subject, Room
    from app.models.core import Semester, Program, Section
    from sqlalchemy import func
    
    fac_count = await db.execute(select(func.count(Faculty.id)).where(Faculty.department_id == current_user.department_id, Faculty.deleted_at == None))
    sub_count = await db.execute(select(func.count(Subject.id)).where(Subject.department_id == current_user.department_id, Subject.deleted_at == None))
    
    # Sections belong to Semesters which belong to Programs which belong to Departments
    sec_query = await db.execute(
        select(func.count(Section.id))
        .join(Semester, Section.semester_id == Semester.id)
        .join(Program, Semester.program_id == Program.id)
        .where(Program.department_id == current_user.department_id)
        .where(Section.deleted_at == None)
    )
    sec_count = sec_query.scalar() or 0
    
    # Rooms belonging to department
    room_query = await db.execute(
        select(func.count(Room.id))
        .where(Room.institution_id == current_user.institution_id)
        .where(Room.department_id == current_user.department_id)
        .where(Room.type.notin_(['Lab', 'Laboratory']))
        .where(Room.deleted_at == None)
    )
    room_count = room_query.scalar() or 0

    # Labs belonging to department
    lab_query = await db.execute(
        select(func.count(Room.id))
        .where(Room.institution_id == current_user.institution_id)
        .where(Room.department_id == current_user.department_id)
        .where(Room.type.in_(['Lab', 'Laboratory']))
        .where(Room.deleted_at == None)
    )
    lab_count = lab_query.scalar() or 0
    
    # Active timetables (distinct semesters with entries in this department)
    from app.models.timetable import TimetableEntry
    tt_query = await db.execute(
        select(func.count(func.distinct(TimetableEntry.semester_id)))
        .join(Semester, TimetableEntry.semester_id == Semester.id)
        .join(Program, Semester.program_id == Program.id)
        .where(Program.department_id == current_user.department_id)
        .where(TimetableEntry.deleted_at == None)
    )
    active_tt_count = tt_query.scalar() or 0
    
    return {
        "faculty": fac_count.scalar() or 0,
        "subjects": sub_count.scalar() or 0,
        "sections": sec_count,
        "rooms": room_count,
        "labs": lab_count,
        "activeTimetables": active_tt_count,
        "draftTimetables": 0,
        "hardConflicts": 0,
        "softConflicts": 0
    }

@router.get("/admin/recent-activity")
async def get_admin_recent_activity(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    role_val = getattr(current_user.role, 'value', current_user.role)
    if str(role_val) not in ["ADMIN", "DEPT_ADMIN"]:
        from fastapi import HTTPException
        raise HTTPException(status_code=403, detail="Not authorized")
        
    if not current_user.department_id:
        return []

    # Get recent audit logs for this department
    from app.models.audit import AuditLog
    from app.models.core import Department
    from datetime import datetime
    
    # Get department name
    dept_query = await db.execute(select(Department).where(Department.id == current_user.department_id))
    dept = dept_query.scalars().first()
    dept_name = dept.name if dept else None

    # Try to filter by department name if it's stored in audit log
    if dept_name:
        logs_query = await db.execute(select(AuditLog).where(AuditLog.department_name == dept_name).order_by(AuditLog.created_at.desc()).limit(5))
    else:
        logs_query = await db.execute(select(AuditLog).where(AuditLog.user_id == current_user.id).order_by(AuditLog.created_at.desc()).limit(5))
        
    logs = logs_query.scalars().all()
    
    activity = []
    for log in logs:
        time_diff = datetime.utcnow() - log.created_at
        if time_diff.total_seconds() < 3600:
            time_str = f"{int(time_diff.total_seconds() / 60)} mins ago"
        elif time_diff.total_seconds() < 86400:
            time_str = f"{int(time_diff.total_seconds() / 3600)} hours ago"
        else:
            time_str = f"{int(time_diff.total_seconds() / 86400)} days ago"
            
        activity.append({
            "id": log.id,
            "dept": log.department_name or "Department",
            "action": log.action,
            "time": time_str,
            "type": "create" if "Created" in log.action else ("delete" if "Deleted" in log.action else "update")
        })
        
    return activity
