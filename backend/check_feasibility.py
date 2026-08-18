import asyncio
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.database import async_session
from app.models.timetable import TimetableEntry
from app.models.scheduling import CourseAllocation
from app.models.core import Section, Semester, Program
from app.models.infrastructure import Subject, Room
from app.models.faculty import Faculty
import pandas as pd

async def check_data():
    async with async_session() as session:
        rooms = (await session.execute(select(Room))).scalars().all()
        sections = (await session.execute(select(Section))).scalars().all()
        allocations = (await session.execute(select(CourseAllocation))).scalars().all()
        subjects = (await session.execute(select(Subject))).scalars().all()
        faculty = (await session.execute(select(Faculty))).scalars().all()
        
        print(f"--- Data Summary ---")
        print(f"Total Rooms: {len(rooms)}")
        for r in rooms:
            print(f"  Room {r.room_number}: Cap {r.capacity}, Type {r.type}")
            
        print(f"\nTotal Sections: {len(sections)}")
        for s in sections:
            print(f"  Section {s.name}: Strength {s.student_strength}")
            
        print(f"\nTotal Subjects: {len(subjects)}")
        subject_map = {}
        for sub in subjects:
            hours = (sub.lecture_hours or 0) + (sub.tutorial_hours or 0)
            if hours == 0: hours = 1
            is_lab = 'lab' in str(sub.type).lower() or 'practical' in str(sub.type).lower()
            if is_lab: hours = sub.practical_hours if sub.practical_hours else 2
            subject_map[sub.id] = {"name": sub.name, "hours": hours, "is_lab": is_lab}
            
        print(f"\nTotal Allocations: {len(allocations)}")
        total_hours = 0
        lab_hours = 0
        theory_hours = 0
        allocs_per_section = {}
        
        for a in allocations:
            sub = subject_map.get(a.subject_id)
            if sub:
                total_hours += sub["hours"]
                if sub["is_lab"]:
                    lab_hours += sub["hours"]
                else:
                    theory_hours += sub["hours"]
                    
                if a.section_id not in allocs_per_section:
                    allocs_per_section[a.section_id] = 0
                allocs_per_section[a.section_id] += sub["hours"]
            else:
                print(f"  Warning: Subject not found for allocation {a.id}")
                
        print(f"  Total Weekly Hours Required: {total_hours}")
        print(f"  Total Theory Hours: {theory_hours}")
        print(f"  Total Lab Hours: {lab_hours}")
        
        for sec_id, hrs in allocs_per_section.items():
            sec_name = next((s.name for s in sections if s.id == sec_id), "Unknown")
            print(f"  Section {sec_name} needs {hrs} hours/week")
            
        print(f"\nCapacity Analysis:")
        total_room_slots = len(rooms) * 30  # 5 days * 6 slots
        print(f"  Total Room Slots Available: {total_room_slots}")
        if total_hours > total_room_slots:
            print("  CRITICAL: Required hours exceed available room slots!")
            
        for s in sections:
            eligible_theory_rooms = [r for r in rooms if r.capacity >= s.student_strength and 'lab' not in str(r.type).lower()]
            eligible_lab_rooms = [r for r in rooms if r.capacity >= min(s.student_strength, 30) and 'lab' in str(r.type).lower()]
            print(f"  Section {s.name} (Strength {s.student_strength}):")
            print(f"    Eligible Theory Rooms: {len(eligible_theory_rooms)}")
            print(f"    Eligible Lab Rooms: {len(eligible_lab_rooms)}")

if __name__ == "__main__":
    asyncio.run(check_data())
