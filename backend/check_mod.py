import asyncio
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.database import async_session
from app.models.scheduling import CourseAllocation
from app.models.infrastructure import Subject

async def main():
    async with async_session() as session:
        allocations = (await session.execute(select(CourseAllocation))).scalars().all()
        subjects = {s.id: s for s in (await session.execute(select(Subject))).scalars().all()}
        
        for alloc in allocations:
            sub = subjects.get(alloc.subject_id)
            if not sub: continue
            
            is_lab = 'lab' in str(sub.type).lower() or 'practical' in str(sub.type).lower()
            
            if is_lab:
                prac_hrs = sub.practical_hours or 0
                block_size = sub.lab_block_size or 2
                
                if prac_hrs > 0 and block_size > 1 and (prac_hrs % block_size) != 0:
                    print(f"CONTRADICTION! Subject {sub.name}: prac_hrs={prac_hrs}, block_size={block_size}. Math won't divide evenly.")
            else:
                weekly_hrs = (sub.lecture_hours or 0) + (sub.tutorial_hours or 0)
                if weekly_hrs == 0:
                    print(f"WARNING: Subject {sub.name} has 0 weekly theory hours.")

if __name__ == "__main__":
    asyncio.run(main())
