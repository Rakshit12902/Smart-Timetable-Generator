import asyncio
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import text

async def check():
    engine = create_async_engine('sqlite+aiosqlite:///./college_timetable.db')
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    async with async_session() as db:
        result = await db.execute(text('SELECT email, role, hashed_password, access_code FROM users WHERE role="DEPT_ADMIN"'))
        users = result.fetchall()
        for u in users:
            print(f"Email: {u[0]}, Role: {u[1]}, HasPwd: {bool(u[2])}, AccessCode: {u[3]}")

asyncio.run(check())
