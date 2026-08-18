import uuid
from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import and_

from app.models.timetable import TimetableEntry
from app.models.scheduling import CourseAllocation
from app.models.core import Section
from app.models.infrastructure import Room, Subject

async def validate_move(
    db: AsyncSession,
    entry_id: str,
    new_room_id: str,
    new_day: str,
    new_start_time: str,
    ignore_entry_id: Optional[str] = None
) -> List[str]:
    """
    Validates if moving a timetable entry to a new slot/room introduces any conflicts.
    Returns a list of error messages. If empty, the move is valid.
    """
    conflicts = []
    
    # 1. Fetch the target entry and its allocation
    entry_query = await db.execute(select(TimetableEntry).where(TimetableEntry.id == uuid.UUID(entry_id)))
    entry = entry_query.scalars().first()
    if not entry:
        conflicts.append("Timetable entry not found.")
        return conflicts
        
    alloc_query = await db.execute(select(CourseAllocation).where(CourseAllocation.id == entry.allocation_id))
    alloc = alloc_query.scalars().first()
    if not alloc:
        conflicts.append("Course allocation not found for this entry.")
        return conflicts

    # 2. Fetch the new room and section details
    room_query = await db.execute(select(Room).where(Room.id == uuid.UUID(new_room_id)))
    new_room = room_query.scalars().first()
    if not new_room:
        conflicts.append("Target room not found.")
        return conflicts
        
    section_query = await db.execute(select(Section).where(Section.id == alloc.section_id))
    section = section_query.scalars().first()
    
    subject_query = await db.execute(select(Subject).where(Subject.id == alloc.subject_id))
    subject = subject_query.scalars().first()
    
    # 3. Check Room Capacity & Home Room constraints
    is_lab = bool(subject and (subject.type in ['Practical', 'Lab'] or getattr(subject, 'weekly_lab_hours', 0) > 0))
    if section:
        if new_room.capacity < section.student_strength:
            required_capacity = min(section.student_strength, 30) if is_lab else section.student_strength
            if new_room.capacity < required_capacity:
                conflicts.append(f"Room capacity ({new_room.capacity}) is less than required ({required_capacity}).")
                
        if is_lab and section.home_lab_room_id and str(section.home_lab_room_id) != new_room_id:
            conflicts.append(f"Move violates Home Lab Room constraint. This section must use lab room {section.home_lab_room_id}.")
        elif not is_lab and section.home_room_id and str(section.home_room_id) != new_room_id:
            conflicts.append(f"Move violates Home Room constraint. This section must use room {section.home_room_id}.")

    from datetime import datetime
    parsed_start_time = datetime.strptime(new_start_time, "%H:%M").time()
    
    # 4. Check Overlaps
    # Fetch all entries for the new day (excluding the current entry)
    day_overlap_query = await db.execute(
        select(TimetableEntry).where(
            and_(
                TimetableEntry.institution_id == entry.institution_id,
                TimetableEntry.day_of_week == new_day,
                TimetableEntry.id != uuid.UUID(entry_id),
                TimetableEntry.deleted_at == None
            )
        )
    )
    day_entries = day_overlap_query.scalars().all()
    
    if ignore_entry_id:
        day_entries = [e for e in day_entries if str(e.id) != ignore_entry_id]
        
    # Filter by time in Python to avoid SQLite time formatting quirks
    overlapping_entries = [e for e in day_entries if e.start_time.strftime("%H:%M") == new_start_time]
    
    # Check Room Overlap
    for overlap in overlapping_entries:
        if str(overlap.room_id) == new_room_id:
            conflicts.append(f"Room {new_room.room_number if new_room else 'target'} is already booked for this slot.")
            
        # For faculty and section overlaps, we need the allocation of the overlapping entry
        overlap_alloc_query = await db.execute(select(CourseAllocation).where(CourseAllocation.id == overlap.allocation_id))
        overlap_alloc = overlap_alloc_query.scalars().first()
        
        if overlap_alloc:
            # Check Faculty Overlap
            if overlap_alloc.faculty_id == alloc.faculty_id:
                conflicts.append("The faculty member is already teaching another class during this slot.")
            
            # Check Section Overlap
            if overlap_alloc.section_id == alloc.section_id:
                conflicts.append("The section already has another class during this slot.")
                
    return conflicts
