import asyncio
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.database import async_session
from app.models.scheduling import CourseAllocation
from app.models.infrastructure import Subject
from app.models.faculty import Faculty
from app.models.faculty_preferences import FacultyPreference

async def debug_infeasible():
    async with async_session() as session:
        allocations = (await session.execute(select(CourseAllocation))).scalars().all()
        subjects = (await session.execute(select(Subject))).scalars().all()
        faculties = (await session.execute(select(Faculty))).scalars().all()
        prefs = (await session.execute(select(FacultyPreference))).scalars().all()
        
        pref_dict = {p.faculty_id: p for p in prefs}
        subject_dict = {s.id: s for s in subjects}
        
        print("Checking for logical contradictions in constraints...\n")
        
        for alloc in allocations:
            sub = subject_dict.get(alloc.subject_id)
            if not sub: continue
            
            is_lab = 'lab' in str(sub.type).lower() or 'practical' in str(sub.type).lower()
            lab_block_size = sub.practical_hours if (is_lab and sub.practical_hours) else (2 if is_lab else 1)
            
            fac = next((f for f in faculties if f.id == alloc.faculty_id), None)
            if not fac: continue
            
            # Max consecutive hours
            # If not in pref_data, it defaults to 2 in engine.py!
            fac_pref = pref_dict.get(fac.id)
            max_consec = fac_pref.max_consecutive_hours if fac_pref and getattr(fac_pref, 'max_consecutive_hours', None) is not None else 2
            
            if is_lab and lab_block_size > max_consec:
                print(f"CRITICAL CONTRADICTION: Faculty {fac.first_name} {fac.last_name} (Max Consec = {max_consec}) is assigned to Lab {sub.name} which requires {lab_block_size} consecutive hours.")
                
            # Theory subjects weekly_hours
            weekly_hours = (sub.lecture_hours or 0) + (sub.tutorial_hours or 0)
            if weekly_hours == 0: weekly_hours = 1
            if not is_lab:
                # max per day for theory
                max_per_day = 1 if weekly_hours <= 5 else 2
                # If weekly hours is like 6, it needs 3 days of 2.
                # If weekly hours > 5 * max_per_day, it's infeasible
                if weekly_hours > 5 * max_per_day:
                     print(f"CRITICAL CONTRADICTION: Subject {sub.name} has {weekly_hours} weekly hours but theory limit per day is {max_per_day} (max {max_per_day * 5} per week).")
                     
        print("\nChecking total faculty workload vs max_daily...")
        fac_workload = {}
        for alloc in allocations:
            sub = subject_dict.get(alloc.subject_id)
            if not sub: continue
            is_lab = 'lab' in str(sub.type).lower() or 'practical' in str(sub.type).lower()
            weekly_hours = sub.practical_hours if (is_lab and sub.practical_hours) else ((sub.lecture_hours or 0) + (sub.tutorial_hours or 0))
            if weekly_hours == 0: weekly_hours = 1 if not is_lab else 2
            
            fac_workload[alloc.faculty_id] = fac_workload.get(alloc.faculty_id, 0) + weekly_hours
            
        for fac in faculties:
            workload = fac_workload.get(fac.id, 0)
            fac_pref = pref_dict.get(fac.id)
            max_daily = fac_pref.max_daily_hours if fac_pref and getattr(fac_pref, 'max_daily_hours', None) is not None else 4
            if workload > max_daily * 5:
                print(f"CRITICAL CONTRADICTION: Faculty {fac.first_name} {fac.last_name} assigned {workload} hours, but max_daily * 5 = {max_daily * 5}")
                
        print("Done.")

if __name__ == "__main__":
    asyncio.run(debug_infeasible())
