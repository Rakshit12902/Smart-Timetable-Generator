import asyncio
import json
import uuid
import random
from datetime import datetime, date
from sqlalchemy import select
from app.database import async_session
from app.models import Institution, Department, Program, Semester, Section, Faculty, Room, Subject, CourseAllocation, Building

def gen_id():
    return uuid.uuid4()

async def seed_data():
    async with async_session() as db:
        # Create Institution
        inst = Institution(id=uuid.UUID('11111111-1111-1111-1111-111111111111'), name="Global Tech University", code="GTU")
        db.add(inst)
        
        # Create Department
        dept = Department(id=gen_id(), institution_id=inst.id, name="Computer Science", code="CS", hod="Dr. Alan Turing")
        db.add(dept)
        
        # Create Program
        prog = Program(id=gen_id(), institution_id=inst.id, name="B.Tech Computer Science", code="BTECH-CS", department_id=dept.id, total_semesters=8)
        db.add(prog)
        
        # Create Semester
        sem = Semester(id=gen_id(), institution_id=inst.id, program_id=prog.id, semester_number=3, type="Odd", start_date=date(2026, 8, 1), end_date=date(2026, 12, 15))
        db.add(sem)
        
        # Create Building
        bldg = Building(id=uuid.UUID('22222222-2222-2222-2222-222222222222'), institution_id=inst.id, name="Main Block")
        db.add(bldg)
        
        # Create Rooms (16 rooms)
        rooms = []
        for i in range(1, 13):
            rooms.append(Room(id=gen_id(), institution_id=inst.id, building_id=bldg.id, room_number=f"B10{i}", capacity=65, type="Classroom", building_name="Main Block"))
        for i in range(1, 5):
            rooms.append(Room(id=gen_id(), institution_id=inst.id, building_id=bldg.id, room_number=f"L20{i}", capacity=60, type="Laboratory", building_name="Main Block"))
        db.add_all(rooms)
        
        # Create Sections (8 sections)
        sections = []
        for s in ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']:
            sections.append(Section(id=gen_id(), institution_id=inst.id, semester_id=sem.id, name=f"CSE-3{s}", student_strength=60))
        db.add_all(sections)
        
        # Create Faculty (20 faculty)
        faculty_list = []
        for i in range(1, 21):
            faculty_list.append(Faculty(id=gen_id(), institution_id=inst.id, first_name="Prof.", last_name=f"{chr(64+i)}", employee_code=f"F{i:03d}", max_daily_hours=5, max_consecutive_hours=3, department_id=dept.id))
        db.add_all(faculty_list)
        
        # Create Subjects
        subjects = []
        sub_data = [
            ("Data Structures", "CS301", 4, "Theory", 0),
            ("Database Systems", "CS302", 3, "Theory", 0),
            ("Operating Systems", "CS303", 3, "Theory", 0),
            ("Discrete Math", "MA301", 3, "Theory", 0),
            ("DS Lab", "CS301L", 0, "Laboratory", 2),
            ("DBMS Lab", "CS302L", 0, "Laboratory", 2),
        ]
        for name, code, th, ty, lab in sub_data:
            subjects.append(Subject(id=gen_id(), institution_id=inst.id, department_id=dept.id, semester=3, name=name, code=code, credits=th+lab, type=ty, weekly_theory_hours=th, weekly_lab_hours=lab, lab_block_size=2 if lab>0 else 1))
        db.add_all(subjects)
        
        await db.flush()
        
        # Create Allocations
        allocations = []
        for sec in sections:
            # Randomly pick faculty for each subject
            for sub in subjects:
                fac = random.choice(faculty_list)
                allocations.append(CourseAllocation(
                    id=gen_id(), institution_id=inst.id, semester_id=sem.id,
                    section_id=sec.id, subject_id=sub.id, faculty_id=fac.id
                ))
        db.add_all(allocations)
        
        await db.commit()
        print(f"Mock data seeded! {len(allocations)} allocations created.")

if __name__ == "__main__":
    asyncio.run(seed_data())
