import asyncio
import uuid
from datetime import date
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.database import async_session
from app.models.core import Institution, Department, Program, Semester, Section
from app.models.faculty import Faculty, faculty_subjects
from app.models.infrastructure import Subject, Room, Building
from app.models.scheduling import CourseAllocation

async def seed_data():
    async with async_session() as db:
        print("Starting data seeding...")
        # 1. Check or Create Institution
        inst_id = uuid.UUID('11111111-1111-1111-1111-111111111111')
        bldg_id = uuid.UUID('22222222-2222-2222-2222-222222222222')
        
        # 2. Departments
        depts = [
            {"id": uuid.uuid4(), "name": "Computer Science & Engineering", "code": "CSE", "hod": "Dr. Alan Turing"},
            {"id": uuid.uuid4(), "name": "Electrical Engineering", "code": "EE", "hod": "Dr. Nikola Tesla"},
            {"id": uuid.uuid4(), "name": "Mechanical Engineering", "code": "ME", "hod": "Dr. James Watt"}
        ]
        
        for d in depts:
            db.add(Department(id=d["id"], institution_id=inst_id, name=d["name"], code=d["code"], hod=d["hod"]))
            
        # 3. Programs
        progs = []
        for d in depts:
            pid = uuid.uuid4()
            progs.append({"id": pid, "dept_id": d["id"], "name": f"B.Tech {d['code']}"})
            db.add(Program(id=pid, institution_id=inst_id, department_id=d["id"], name=f"B.Tech {d['code']}", code=d["code"], duration_years=4, total_semesters=8))
            
        # 4. Semesters & Sections
        sems = []
        secs = []
        for p in progs:
            for sem_num in [1, 2]: # Seed first 2 semesters
                sem_id = uuid.uuid4()
                sems.append({"id": sem_id, "prog_id": p["id"], "num": sem_num, "dept_id": p["dept_id"]})
                db.add(Semester(id=sem_id, institution_id=inst_id, program_id=p["id"], semester_number=sem_num, type="Odd" if sem_num%2 else "Even", start_date=date(2026, 8, 1), end_date=date(2026, 12, 15)))
                
                # Sections
                for sec_name in ["A", "B"]:
                    sec_id = uuid.uuid4()
                    secs.append({"id": sec_id, "sem_id": sem_id, "name": f"Section {sec_name}"})
                    db.add(Section(id=sec_id, institution_id=inst_id, semester_id=sem_id, name=f"Section {sec_name}", student_strength=60))
        
        # 5. Rooms
        rooms = []
        for i in range(1, 11):
            rid = uuid.uuid4()
            rtype = "Lab" if i > 8 else "Classroom"
            rooms.append(rid)
            db.add(Room(id=rid, institution_id=inst_id, building_id=bldg_id, room_number=f"Room {100+i}", capacity=65, type=rtype, has_projector=True, has_smart_board=False, department_id=depts[0]["id"]))
            
        await db.commit()
        
        # 6. Subjects & Faculty
        for d in depts:
            dept_id = d["id"]
            # Create Subjects
            dept_subjects = []
            for sem_num in [1, 2]:
                for s_idx in range(1, 5):
                    sub_id = uuid.uuid4()
                    dept_subjects.append({"id": sub_id, "sem": sem_num})
                    db.add(Subject(id=sub_id, institution_id=inst_id, department_id=dept_id, code=f"{d['code']}{sem_num}0{s_idx}", name=f"{d['code']} Subject {sem_num}.{s_idx}", semester=sem_num, type="Core", credits=3, weekly_theory_hours=3, weekly_lab_hours=0))
            
            # Create Faculty
            dept_faculties = []
            for f_idx in range(1, 6):
                fac_id = uuid.uuid4()
                dept_faculties.append(fac_id)
                db.add(Faculty(id=fac_id, institution_id=inst_id, department_id=dept_id, employee_code=f"FAC-{d['code']}-{f_idx}", first_name="Prof.", last_name=f"{d['code']}{f_idx}", designation="Assistant Professor"))
            
            await db.commit()
            
            # Map Faculty to Subjects (Assign 2 subjects to each faculty)
            for i, fac_id in enumerate(dept_faculties):
                s1 = dept_subjects[i % len(dept_subjects)]["id"]
                s2 = dept_subjects[(i+1) % len(dept_subjects)]["id"]
                await db.execute(faculty_subjects.insert().values([
                    {"faculty_id": fac_id, "subject_id": s1},
                    {"faculty_id": fac_id, "subject_id": s2}
                ]))
            
            await db.commit()
            
            # 7. Course Allocations
            # For each section in this department, assign all subjects in its semester to a random faculty who teaches it
            dept_sems = [s for s in sems if s["dept_id"] == dept_id]
            for sem in dept_sems:
                sem_secs = [s for s in secs if s["sem_id"] == sem["id"]]
                sem_subs = [s for s in dept_subjects if s["sem"] == sem["num"]]
                
                for sec in sem_secs:
                    for sub in sem_subs:
                        # Find a faculty that teaches this subject
                        fac_id = dept_faculties[0] # Fallback
                        alloc_id = uuid.uuid4()
                        db.add(CourseAllocation(id=alloc_id, institution_id=inst_id, semester_id=sem["id"], faculty_id=fac_id, subject_id=sub["id"], section_id=sec["id"]))

        await db.commit()
        print("Successfully seeded database with large mock dataset!")

if __name__ == "__main__":
    asyncio.run(seed_data())
