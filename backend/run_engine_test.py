import asyncio
import traceback
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.database import async_session
from app.models.core import Institution, Section
from app.models.scheduling import CourseAllocation
from app.models.infrastructure import Subject, Room
from app.models.faculty import Faculty
from app.models.faculty_preferences import FacultyPreference
from app.scheduler.engine import generate_timetable

async def main():
    async with async_session() as session:
        inst = (await session.execute(select(Institution))).scalars().first()
        if not inst:
            return
            
        allocations = (await session.execute(select(CourseAllocation))).scalars().all()
        rooms = (await session.execute(select(Room))).scalars().all()
        sections = (await session.execute(select(Section))).scalars().all()
        subjects = {s.id: s for s in (await session.execute(select(Subject))).scalars().all()}
        
        alloc_data = []
        for a in allocations:
            subject = subjects.get(a.subject_id)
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
        section_data = [{"id": str(s.id), "student_strength": s.student_strength, "home_room_id": None, "home_lab_room_id": None} for s in sections]
        
        fac_prefs = (await session.execute(select(FacultyPreference))).scalars().all()
        pref_data = {str(fp.faculty_id): {"preferred_slots": fp.preferred_slots or [], "unpreferred_slots": fp.unpreferred_slots or [], "max_daily_hours": fp.max_daily_hours, "max_consecutive_hours": fp.max_consecutive_hours} for fp in fac_prefs}
        
        print("Starting engine test...")
        try:
            result = generate_timetable(alloc_data, room_data, section_data, pref_data=pref_data)
            print("SUCCESS! Generated length:", len(result))
        except Exception as e:
            print("FAILED:")
            traceback.print_exc()

if __name__ == "__main__":
    asyncio.run(main())
