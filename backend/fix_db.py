import asyncio
import os
import sys

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.database import async_session
from app.models.core import Program, Department

async def fix_programs():
    async with async_session() as session:
        # Get the first department to use as a fallback, or just any admin's department
        res = await session.execute(select(Department))
        dept = res.scalars().first()
        if not dept:
            print("No department found in DB.")
            return

        res = await session.execute(select(Program).where(Program.department_id == None))
        programs = res.scalars().all()
        
        count = 0
        for prog in programs:
            prog.department_id = dept.id
            count += 1
            
        if count > 0:
            await session.commit()
            print(f"Fixed {count} programs by assigning them to department '{dept.name}'.")
        else:
            print("No programs with missing department_id found.")

if __name__ == "__main__":
    asyncio.run(fix_programs())
