from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from uuid import UUID
from datetime import datetime, time, timedelta
from app.database import get_db
from app.models.timetable import TimetableEntry
from app.models.scheduling import CourseAllocation
from app.models.core import Section
from app.models.faculty import Faculty
from app.models.infrastructure import Subject, Room

router = APIRouter()

DAYS_MAP = {
    'Monday': 0,
    'Tuesday': 1,
    'Wednesday': 2,
    'Thursday': 3,
    'Friday': 4,
    'Saturday': 5,
    'Sunday': 6
}

def generate_ics_calendar(events_data: list, title: str) -> str:
    """
    Generates standard RFC 5545 .ics iCal data for a list of weekly timetable events.
    """
    lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//Smart Timetable Generator//NONSGML v2.0//EN",
        "CALSCALE:GREGORIAN",
        "METHOD:PUBLISH",
        f"X-WR-CALNAME:{title}"
    ]
    
    # Calculate base date (e.g., current week's Monday)
    now = datetime.utcnow()
    monday = now - timedelta(days=now.weekday())
    
    for idx, event in enumerate(events_data):
        day_str = event.get('day_of_week', 'Monday')
        day_offset = DAYS_MAP.get(day_str, 0)
        event_date = monday + timedelta(days=day_offset)
        
        start_time_obj = event['start_time']
        end_time_obj = event['end_time']
        
        if isinstance(start_time_obj, str):
            h, m = map(int, start_time_obj.split(':')[:2])
            start_time_obj = time(h, m)
        if isinstance(end_time_obj, str):
            h, m = map(int, end_time_obj.split(':')[:2])
            end_time_obj = time(h, m)
            
        dtstart = datetime.combine(event_date.date(), start_time_obj)
        dtend = datetime.combine(event_date.date(), end_time_obj)
        
        start_str = dtstart.strftime("%Y%m%dT%H%M%S")
        end_str = dtend.strftime("%Y%m%dT%H%M%S")
        summary = f"{event.get('subject_code', '')} {event.get('subject_name', 'Class')}"
        description = f"Faculty: {event.get('faculty_name', 'N/A')}\\nSection: {event.get('section_name', 'N/A')}"
        location = f"Room {event.get('room_number', 'TBD')}"
        
        lines.extend([
            "BEGIN:VEVENT",
            f"UID:tt-event-{idx}-{dtstart.strftime('%Y%m%d%H%M%S')}@smarttimetable.local",
            f"DTSTAMP:{now.strftime('%Y%m%dT%H%M%SZ')}",
            f"DTSTART:{start_str}",
            f"DTEND:{end_str}",
            f"SUMMARY:{summary}",
            f"DESCRIPTION:{description}",
            f"LOCATION:{location}",
            "RRULE:FREQ=WEEKLY",
            "END:VEVENT"
        ])
        
    lines.append("END:VCALENDAR")
    return "\r\n".join(lines)

from app.models.user import User
from app.api.deps import get_current_active_user

@router.get("/faculty/{faculty_id}")
async def get_faculty_ical(faculty_id: UUID, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    fac_res = await db.execute(select(Faculty).where(Faculty.institution_id == current_user.institution_id).where(Faculty.id == faculty_id).where(Faculty.deleted_at == None))
    faculty = fac_res.scalars().first()
    if not faculty:
        raise HTTPException(status_code=404, detail="Faculty not found")
        
    allocs_res = await db.execute(select(CourseAllocation).where(CourseAllocation.institution_id == current_user.institution_id).where(CourseAllocation.faculty_id == faculty_id).where(CourseAllocation.deleted_at == None))
    allocs = allocs_res.scalars().all()
    alloc_ids = [a.id for a in allocs]
    
    if not alloc_ids:
        entries = []
    else:
        entries_res = await db.execute(select(TimetableEntry).where(TimetableEntry.institution_id == current_user.institution_id).where(TimetableEntry.allocation_id.in_(alloc_ids)).where(TimetableEntry.deleted_at == None))
        entries = entries_res.scalars().all()
    
    events = []
    for e in entries:
        alloc = next((a for a in allocs if a.id == e.allocation_id), None)
        if not alloc:
            continue
        sub_res = await db.execute(select(Subject).where(Subject.institution_id == current_user.institution_id).where(Subject.id == alloc.subject_id))
        subject = sub_res.scalars().first()
        room_res = await db.execute(select(Room).where(Room.institution_id == current_user.institution_id).where(Room.id == e.room_id))
        room = room_res.scalars().first()
        sec_res = await db.execute(select(Section).where(Section.institution_id == current_user.institution_id).where(Section.id == alloc.section_id))
        sec = sec_res.scalars().first()
        
        events.append({
            "day_of_week": e.day_of_week,
            "start_time": e.start_time,
            "end_time": e.end_time,
            "subject_code": subject.code if subject else "",
            "subject_name": subject.name if subject else "Class",
            "faculty_name": f"{faculty.first_name} {faculty.last_name}",
            "section_name": sec.name if sec else "",
            "room_number": room.room_number if room else ""
        })
        
    fac_name = f"{faculty.first_name} {faculty.last_name}"
    ics_content = generate_ics_calendar(events, f"Timetable - {fac_name}")
    return Response(content=ics_content, media_type="text/calendar", headers={
        "Content-Disposition": f"attachment; filename=timetable_faculty_{faculty_id}.ics"
    })

@router.get("/section/{section_id}")
async def get_section_ical(section_id: UUID, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    sec_res = await db.execute(select(Section).where(Section.institution_id == current_user.institution_id).where(Section.id == section_id).where(Section.deleted_at == None))
    section = sec_res.scalars().first()
    if not section:
        raise HTTPException(status_code=404, detail="Section not found")
        
    allocs_res = await db.execute(select(CourseAllocation).where(CourseAllocation.institution_id == current_user.institution_id).where(CourseAllocation.section_id == section_id).where(CourseAllocation.deleted_at == None))
    allocs = allocs_res.scalars().all()
    alloc_ids = [a.id for a in allocs]
    
    if not alloc_ids:
        entries = []
    else:
        entries_res = await db.execute(select(TimetableEntry).where(TimetableEntry.institution_id == current_user.institution_id).where(TimetableEntry.allocation_id.in_(alloc_ids)).where(TimetableEntry.deleted_at == None))
        entries = entries_res.scalars().all()
    
    events = []
    for e in entries:
        alloc = next((a for a in allocs if a.id == e.allocation_id), None)
        if not alloc:
            continue
        sub_res = await db.execute(select(Subject).where(Subject.institution_id == current_user.institution_id).where(Subject.id == alloc.subject_id))
        subject = sub_res.scalars().first()
        room_res = await db.execute(select(Room).where(Room.institution_id == current_user.institution_id).where(Room.id == e.room_id))
        room = room_res.scalars().first()
        fac_res = await db.execute(select(Faculty).where(Faculty.institution_id == current_user.institution_id).where(Faculty.id == alloc.faculty_id))
        fac = fac_res.scalars().first()
        
        events.append({
            "day_of_week": e.day_of_week,
            "start_time": e.start_time,
            "end_time": e.end_time,
            "subject_code": subject.code if subject else "",
            "subject_name": subject.name if subject else "Class",
            "faculty_name": f"{fac.first_name} {fac.last_name}" if fac else "",
            "section_name": section.name,
            "room_number": room.room_number if room else ""
        })
        
    ics_content = generate_ics_calendar(events, f"Timetable - Section {section.name}")
    return Response(content=ics_content, media_type="text/calendar", headers={
        "Content-Disposition": f"attachment; filename=timetable_section_{section_id}.ics"
    })
