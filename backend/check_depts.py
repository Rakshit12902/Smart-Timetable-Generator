import asyncio
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import text

async def check():
    engine = create_async_engine('sqlite+aiosqlite:///./college_timetable.db')
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    async with async_session() as db:
        result = await db.execute(text('SELECT id, name, code, hod FROM departments'))
        depts = result.fetchall()
        for d in depts:
            print(f"Dept: {d[1]} ({d[2]}), HOD: {d[3]}")
        
        result2 = await db.execute(text('SELECT email, role FROM users'))
        users = result2.fetchall()
        print("\nAll Users:")
        for u in users:
            print(f"User: {u[0]}, Role: {u[1]}")

asyncio.run(check())
