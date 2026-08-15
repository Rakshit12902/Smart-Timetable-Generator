import asyncio
from app.database import engine, async_session
from app.models.audit import AuditLog
from sqlalchemy.future import select

async def seed_audit():
    async with async_session() as db:
        # Create a mock audit log
        log = AuditLog(
            user_id="11111111-1111-1111-1111-111111111111", # any valid user ID works, or even mock since it's just for display
            user_name="Super Admin",
            user_role="SuperAdmin",
            department_name="System",
            action="Created Audit System",
            target_entity="Core Infrastructure"
        )
        db.add(log)
        await db.commit()

if __name__ == "__main__":
    asyncio.run(seed_audit())
