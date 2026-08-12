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
    
    total_classes_query = await db.execute(select(func.count(TimetableEntry.id)).where(TimetableEntry.deleted_at == None))
    total_classes = total_classes_query.scalar() or 0
    
    pending_swaps_query = await db.execute(select(func.count(SwapRequest.id)).where(SwapRequest.status == "PENDING"))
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
