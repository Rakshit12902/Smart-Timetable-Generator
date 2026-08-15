import asyncio
import os
import sys

# Add the backend directory to Python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.database import get_db, async_session
from app.models.user import User, RoleEnum
from app.core.security import get_password_hash

async def seed_superadmin():
    async with async_session() as db:
        try:
            # Check if superadmin exists
            result = await db.execute(select(User).filter(User.email == "superadmin@demo.com"))
            existing = result.scalars().first()
            
            if existing:
                print("SuperAdmin already exists.")
                if existing.role != RoleEnum.SUPER_ADMIN:
                    existing.role = RoleEnum.SUPER_ADMIN
                    await db.commit()
                    print("Updated existing user to SUPER_ADMIN role.")
                return

            print("Creating SuperAdmin user...")
            
            superadmin = User(
                email="superadmin@demo.com",
                hashed_password=get_password_hash("password123"),
                first_name="Super",
                last_name="Admin",
                role=RoleEnum.SUPER_ADMIN,
                is_active=True
            )
            
            db.add(superadmin)
            await db.commit()
            print("SuperAdmin created successfully! (email: superadmin@demo.com, password: password123)")
            
        except Exception as e:
            print(f"Error seeding SuperAdmin: {e}")
            await db.rollback()

if __name__ == "__main__":
    asyncio.run(seed_superadmin())
