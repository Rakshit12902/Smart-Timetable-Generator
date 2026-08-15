import asyncio
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import text
from app.core.security import get_password_hash

async def reset():
    engine = create_async_engine('sqlite+aiosqlite:///./college_timetable.db')
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    async with async_session() as db:
        hashed = get_password_hash('rakshit')
        await db.execute(text(f"UPDATE users SET hashed_password='{hashed}' WHERE email='rakshitkatiyar808@gmail.com'"))
        await db.commit()
    print('Password reset successfully')

asyncio.run(reset())
