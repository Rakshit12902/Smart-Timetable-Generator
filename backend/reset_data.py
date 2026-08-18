import asyncio
import os
import sys

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import delete
from app.database import async_session
from app.models.timetable import TimetableEntry
from app.models.scheduling import CourseAllocation
from app.models.core import Section, Semester, Program
from app.models.infrastructure import Subject, Room
from app.models.faculty import Faculty

async def reset_data():
    async with async_session() as session:
        print("Starting cleanup of Admin-imported academic data...")
        
        # We only delete the academic records (Allocations, Sections, Subjects, etc.)
        # We DO NOT delete Institutions, Departments, Users, or Buildings (Super Admin data)
        
        print("Clearing Timetable Entries...")
        await session.execute(delete(TimetableEntry))
        
        print("Clearing Course Allocations...")
        await session.execute(delete(CourseAllocation))
        
        print("Clearing Sections...")
        await session.execute(delete(Section))
        
        print("Clearing Semesters...")
        await session.execute(delete(Semester))
        
        print("Clearing Programs...")
        await session.execute(delete(Program))
        
        print("Clearing Subjects...")
        await session.execute(delete(Subject))
        
        print("Clearing Faculty...")
        await session.execute(delete(Faculty))
        
        print("Clearing Rooms...")
        await session.execute(delete(Room))
        
        await session.commit()
        print("SUCCESS: All Admin academic data has been removed. Super Admin data is untouched.")

if __name__ == "__main__":
    asyncio.run(reset_data())
