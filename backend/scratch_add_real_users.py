import asyncio
import uuid
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy.future import select

# We need to import our models
from app.models.user import User, RoleEnum
from app.models.core import Institution
from app.core.security import get_password_hash
from app.database import async_session

async def add_real_users():
    async with async_session() as session:
        # Get the mock institution
        inst_query = await session.execute(select(Institution).where(Institution.code == "DEF-UNI"))
        institution = inst_query.scalars().first()
        
        if not institution:
            print("Institution not found. Please run seed_mock_users.py first.")
            return

        # 1. Add Google Account as Admin
        google_email = "rakshitkatiyar808@gmail.com"
        g_query = await session.execute(select(User).where(User.email == google_email))
        if not g_query.scalars().first():
            g_user = User(
                id=uuid.uuid4(),
                institution_id=institution.id,
                email=google_email,
                hashed_password=get_password_hash("password"),
                first_name="Rakshit",
                last_name="Google",
                role=RoleEnum.ADMIN,
                is_active=True,
            )
            session.add(g_user)
            print(f"Added {google_email} as Admin")

        # 2. Add Microsoft Account as Admin
        ms_email = "rakshitkatiyar9@gmail.com"
        m_query = await session.execute(select(User).where(User.email == ms_email))
        if not m_query.scalars().first():
            m_user = User(
                id=uuid.uuid4(),
                institution_id=institution.id,
                email=ms_email,
                hashed_password=get_password_hash("password"),
                first_name="Rakshit",
                last_name="Microsoft",
                role=RoleEnum.ADMIN,
                is_active=True,
            )
            session.add(m_user)
            print(f"Added {ms_email} as Admin")
            
        await session.commit()
        print("Success! Users have been added to the database.")

if __name__ == "__main__":
    asyncio.run(add_real_users())
