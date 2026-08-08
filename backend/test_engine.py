import asyncio
import collections
from app.database import async_session
from sqlalchemy.future import select
from app.models.scheduling import CourseAllocation
from app.models.core import Section
from app.models.infrastructure import Subject, Room
from app.scheduler.engine import generate_timetable

async def run():
    async with async_session() as db:
        allocs = await db.execute(select(CourseAllocation))
        allocations = allocs.scalars().all()
        rooms_res = await db.execute(select(Room))
        rooms = rooms_res.scalars().all()
        sections_res = await db.execute(select(Section))
        sections = sections_res.scalars().all()

        alloc_data = []
        for a in allocations:
            subject_res = await db.execute(select(Subject).where(Subject.id == a.subject_id))
            subject = subject_res.scalars().first()
            alloc_data.append({
                "id": str(a.id),
                "faculty_id": str(a.faculty_id),
                "section_id": str(a.section_id),
                "subject_id": str(a.subject_id),
                "weekly_hours": subject.weekly_theory_hours if subject else 1
            })
        room_data = [{"id": str(r.id), "capacity": r.capacity, "type": r.type} for r in rooms]
        section_data = [{"id": str(s.id), "student_strength": s.student_strength} for s in sections]

        results = generate_timetable(alloc_data, room_data, section_data, [])
        
        # Check overlaps
        overlaps = collections.defaultdict(list)
        for r in results:
            alloc_id = r['allocation_id']
            sec_id = next(a['section_id'] for a in alloc_data if a['id'] == alloc_id)
            overlaps[(r['day_of_week'], r['start_time'], sec_id)].append(alloc_id)
            
        found = False
        for k, v in overlaps.items():
            if len(v) > 1:
                print(f"OVERLAP: {k} -> {v}")
                found = True
        
        if not found:
            print("NO OVERLAPS")
            
asyncio.run(run())
