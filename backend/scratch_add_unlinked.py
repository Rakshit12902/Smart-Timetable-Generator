import asyncio
import uuid
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy.future import select

from app.models.user import User, RoleEnum
from app.models.core import Institution
from app.models.faculty import Faculty
from app.core.security import get_password_hash
from app.database import async_session

async def add_unlinked_user():
    async with async_session() as session:
        inst_query = await session.execute(select(Institution).where(Institution.code == "GTU"))
        institution = inst_query.scalars().first()
        
        if not institution:
            print("Institution not found.")
            return

        from app.models.core import Department
        dept_query = await session.execute(select(Department).where(Department.institution_id == institution.id))
        department = dept_query.scalars().first()

        # Check if the test user already exists
        test_code = "FAC-TEST-1234"
        query = await session.execute(select(User).where(User.access_code == test_code))
        if not query.scalars().first():
            new_user = User(
                id=uuid.uuid4(),
                institution_id=institution.id,
                email=None, # NO EMAIL YET!
                access_code=test_code,
                hashed_password=get_password_hash("password"),
                first_name="Test",
                last_name="Faculty",
                role=RoleEnum.FACULTY,
                is_active=True,
            )
            session.add(new_user)
            
            # Also create the faculty record
            new_faculty = Faculty(
                id=uuid.uuid4(),
                institution_id=institution.id,
                user_id=new_user.id,
                employee_code="T-1234",
                first_name="Test",
                last_name="Faculty",
                department_id=department.id if department else None,
                designation="Assistant Professor",
                specialization="Computer Science",
                min_weekly_hours=10,
                max_weekly_hours=20,
                max_daily_hours=6,
                max_consecutive_hours=3
            )
            session.add(new_faculty)
            
            await session.commit()
            print(f"Success! Added unlinked faculty with Access Code: {test_code}")
        else:
            print("Test user already exists.")

if __name__ == "__main__":
    asyncio.run(add_unlinked_user())
