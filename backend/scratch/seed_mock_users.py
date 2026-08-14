import asyncio
import uuid
import sys
import os

# Add the parent directory to the path so we can import 'app'
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.database import async_session
from app.models.user import User, RoleEnum
from app.core.security import get_password_hash
from sqlalchemy.future import select

async def seed_users():
    async with async_session() as db:
        # Get the default institution id
        institution_id = uuid.UUID('11111111-1111-1111-1111-111111111111')
        
        roles = [RoleEnum.ADMIN, RoleEnum.FACULTY, RoleEnum.STUDENT]
        for role in roles:
            email = f"mock_{role.lower()}@institution.edu"
            result = await db.execute(select(User).where(User.email == email))
            existing = result.scalars().first()
            if not existing:
                new_user = User(
                    email=email,
                    hashed_password=get_password_hash("password"),
                    first_name="Mock",
                    last_name=role.capitalize(),
                    institution_id=institution_id,
                    role=role
                )
                db.add(new_user)
                print(f"Created {email} with role {role}")
            else:
                print(f"{email} already exists.")
        
        await db.commit()

if __name__ == "__main__":
    asyncio.run(seed_users())
