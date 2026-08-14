import asyncio
import uuid
from sqlalchemy.future import select
from app.database import async_session
from app.models.user import User, RoleEnum
from app.models.faculty import Faculty
from app.models.core import Section

async def link_users():
    async with async_session() as db:
        # Link Faculty
        fac_res = await db.execute(select(Faculty).where(Faculty.user_id == None))
        faculties = fac_res.scalars().all()
        for fac in faculties:
            new_user = User(
                id=uuid.uuid4(),
                institution_id=fac.institution_id,
                email=f"{fac.employee_code.lower()}@institution.edu",
                first_name=fac.first_name,
                last_name=fac.last_name,
                role=RoleEnum.FACULTY,
                is_active=True
            )
            db.add(new_user)
            await db.flush() # flush to get the id
            fac.user_id = new_user.id
            fac.email = new_user.email
            print(f"Created user for Faculty {fac.employee_code} ({new_user.email})")

        # Link Sections
        sec_res = await db.execute(select(Section).where(Section.user_id == None))
        sections = sec_res.scalars().all()
        for sec in sections:
            new_user = User(
                id=uuid.uuid4(),
                institution_id=sec.institution_id,
                email=f"section_{uuid.uuid4()}@institution.edu",
                first_name="Section",
                last_name=sec.name,
                role=RoleEnum.STUDENT,
                is_active=True
            )
            db.add(new_user)
            await db.flush()
            sec.user_id = new_user.id
            print(f"Created user for Section {sec.name} ({new_user.email})")

        await db.commit()
        print(f"Successfully linked {len(faculties)} faculty and {len(sections)} sections.")

if __name__ == "__main__":
    asyncio.run(link_users())
