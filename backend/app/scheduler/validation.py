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

    Room conflicts only fire when TWO DIFFERENT SECTIONS try to use the same room
    at the same time. A section moving within its own room is always allowed.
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
    
    # 3. Check Room Capacity only (Home Room constraint removed — AI scheduler assigns
    #    rooms dynamically; forcing home_room_id would block all valid moves)
    is_lab = bool(subject and (subject.type in ['Practical', 'Lab'] or getattr(subject, 'weekly_lab_hours', 0) > 0))
    if section:
        required_capacity = min(section.student_strength, 30) if is_lab else section.student_strength
        if new_room.capacity < required_capacity:
            conflicts.append(f"Room capacity ({new_room.capacity}) is less than required ({required_capacity}) for this section.")

    from datetime import datetime
    parsed_start_time = datetime.strptime(new_start_time, "%H:%M").time()
    
    # 4. Check Overlaps — fetch all entries for the new day (excluding the current entry being moved)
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
        
    # Filter by time slot in Python to avoid SQLite time formatting quirks
    overlapping_entries = [e for e in day_entries if e.start_time.strftime("%H:%M") == new_start_time]
    
    for overlap in overlapping_entries:
        # Fetch the allocation for the overlapping entry so we can check section/faculty
        overlap_alloc_query = await db.execute(select(CourseAllocation).where(CourseAllocation.id == overlap.allocation_id))
        overlap_alloc = overlap_alloc_query.scalars().first()

        # --- Room Conflict ---
        # A room conflict ONLY occurs when a DIFFERENT section is using the same room
        # at the same time. Same section sharing its own room across time slots is fine.
        if str(overlap.room_id) == new_room_id:
            if not overlap_alloc or str(overlap_alloc.section_id) != str(alloc.section_id):
                room_label = new_room.room_number if new_room else new_room_id
                conflicts.append(f"Room {room_label} is already booked by another section in this slot.")
        
        if overlap_alloc:
            # --- Faculty Conflict ---
            # Faculty cannot teach two classes at the same time
            if overlap_alloc.faculty_id == alloc.faculty_id:
                conflicts.append("This faculty member is already teaching another class during this slot.")
            
            # --- Section Conflict ---
            # A section cannot have two classes running simultaneously
            if overlap_alloc.section_id == alloc.section_id:
                conflicts.append("This section already has another class scheduled in this slot.")
                
    return conflicts
