import asyncio
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import text
from app.core.security import get_password_hash

async def fix_passwords():
    engine = create_async_engine('sqlite+aiosqlite:///./college_timetable.db')
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    async with async_session() as db:
        hashed = get_password_hash('password123')
        # Update any DEPT_ADMIN users that don't have a hashed_password set
        await db.execute(text(f"UPDATE users SET hashed_password='{hashed}', access_code=NULL WHERE role='DEPT_ADMIN' AND (hashed_password IS NULL OR hashed_password = '')"))
        await db.commit()
    print('DEPT_ADMIN passwords updated successfully')

asyncio.run(fix_passwords())
