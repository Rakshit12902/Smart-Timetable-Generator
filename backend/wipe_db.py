import asyncio
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import delete
from app.database import async_session
from app.models.core import Department, Program, Semester, Section
from app.models.faculty import Faculty, faculty_subjects
from app.models.infrastructure import Subject, Room
from app.models.scheduling import CourseAllocation
from app.models.timetable import TimetableEntry

async def wipe_db():
    async with async_session() as db:
        print("Wiping all dataset records...")
        
        # We delete in the correct order to avoid foreign key constraints (even if SQLite doesn't enforce by default, it's good practice)
        await db.execute(delete(TimetableEntry))
        await db.execute(delete(CourseAllocation))
        await db.execute(delete(faculty_subjects))
        await db.execute(delete(Faculty))
        await db.execute(delete(Subject))
        await db.execute(delete(Room))
        await db.execute(delete(Section))
        await db.execute(delete(Semester))
        await db.execute(delete(Program))
        await db.execute(delete(Department))
        
        from app.models.user import User
        await db.execute(delete(User).where(User.role != 'SUPER_ADMIN'))

        await db.commit()
        print("Database wiped successfully. Ready for new dataset.")

if __name__ == "__main__":
    asyncio.run(wipe_db())
