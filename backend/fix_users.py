import asyncio
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import text
from app.core.security import get_password_hash

async def fix():
    engine = create_async_engine('sqlite+aiosqlite:///./college_timetable.db')
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    async with async_session() as db:
        hashed = get_password_hash('password123')
        await db.execute(text(f"UPDATE users SET hashed_password='{hashed}' WHERE email IN ('rakshitkatiyar808@gmail.com', 'rakshitkatiyar589@gmail.com')"))
        
        # We need to make sure they are DEPT_ADMIN to login to the Admin portal!
        # Except maybe 808 which is the SuperAdmin. Let's make 589 a DEPT_ADMIN.
        await db.execute(text("UPDATE users SET role='DEPT_ADMIN' WHERE email='rakshitkatiyar589@gmail.com'"))
        
        # If they try to login with 808 into Admin portal, it redirects to SuperAdmin dashboard. 
        # But if they login with 589, it should go to Dept Admin.
        await db.commit()
    print('Fixed users')

asyncio.run(fix())
