import asyncio
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import func
from app.database import async_session
from app.models.timetable import TimetableEntry
from app.models.scheduling import CourseAllocation
from app.models.core import Section, Semester, Program
from app.models.infrastructure import Subject, Room
from app.models.faculty import Faculty

async def check_counts():
    async with async_session() as session:
        counts = {}
        counts['TimetableEntry'] = (await session.execute(select(func.count()).select_from(TimetableEntry))).scalar()
        counts['CourseAllocation'] = (await session.execute(select(func.count()).select_from(CourseAllocation))).scalar()
        counts['Section'] = (await session.execute(select(func.count()).select_from(Section))).scalar()
        counts['Semester'] = (await session.execute(select(func.count()).select_from(Semester))).scalar()
        counts['Program'] = (await session.execute(select(func.count()).select_from(Program))).scalar()
        counts['Subject'] = (await session.execute(select(func.count()).select_from(Subject))).scalar()
        counts['Room'] = (await session.execute(select(func.count()).select_from(Room))).scalar()
        counts['Faculty'] = (await session.execute(select(func.count()).select_from(Faculty))).scalar()
        
        for k, v in counts.items():
            print(f"{k}: {v}")

if __name__ == "__main__":
    asyncio.run(check_counts())
