import asyncio
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import delete
from app.database import async_session
from app.models.core import Department, Program, Semester, Section
from app.models.faculty import Faculty, faculty_subjects
from app.models.infrastructure import Subject, Room
from app.models.scheduling import CourseAllocation
from app.models.timetable import TimetableEntry

async def rollback_seed():
    async with async_session() as db:
        print("Rolling back seed data...")
        
        from sqlalchemy.future import select
        
        fac_res = await db.execute(select(Faculty.id).where(Faculty.employee_code.like('FAC-%')))
        fac_ids = fac_res.scalars().all()
        
        if fac_ids:
            alloc_res = await db.execute(select(CourseAllocation.id).where(CourseAllocation.faculty_id.in_(fac_ids)))
            alloc_ids = alloc_res.scalars().all()
            if alloc_ids:
                await db.execute(delete(TimetableEntry).where(TimetableEntry.allocation_id.in_(alloc_ids)))
            await db.execute(delete(CourseAllocation).where(CourseAllocation.faculty_id.in_(fac_ids)))
            await db.execute(delete(faculty_subjects).where(faculty_subjects.c.faculty_id.in_(fac_ids)))
            await db.execute(delete(Faculty).where(Faculty.id.in_(fac_ids)))
            
        await db.execute(delete(Subject).where(Subject.name.like('%Subject%')))
        await db.execute(delete(Room).where(Room.room_number.like('Room 10%')))
        await db.execute(delete(Section).where(Section.name.in_(['Section A', 'Section B'])))
        
        prog_res = await db.execute(select(Program.id).where(Program.name.like('B.Tech %')))
        prog_ids = prog_res.scalars().all()
        if prog_ids:
            await db.execute(delete(Semester).where(Semester.program_id.in_(prog_ids)))
            await db.execute(delete(Program).where(Program.id.in_(prog_ids)))
            
        await db.execute(delete(Department).where(Department.code.in_(['CSE', 'EE', 'ME'])))

        await db.commit()
        print("Rollback complete.")

if __name__ == "__main__":
    asyncio.run(rollback_seed())
