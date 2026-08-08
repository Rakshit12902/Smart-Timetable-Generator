import asyncio
import uuid
import re
from datetime import date
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.database import async_session
from app.models.core import Institution, Department, Program, Semester, Section
from app.models.faculty import Faculty, faculty_subjects
from app.models.infrastructure import Subject, Room, Building
from app.models.scheduling import CourseAllocation

# DATASETS
departments_data = [
    {"name": "Computer Science & Engineering", "code": "CSE", "hod": "Dr. Amit Sharma"},
    {"name": "Information Technology", "code": "IT", "hod": "Dr. Neha Verma"},
    {"name": "Electronics & Communication", "code": "ECE", "hod": "Dr. Rajesh Singh"},
    {"name": "Electrical Engineering", "code": "EE", "hod": "Dr. Pooja Saxena"},
    {"name": "Mechanical Engineering", "code": "ME", "hod": "Dr. Vivek Mishra"},
    {"name": "Civil Engineering", "code": "CE", "hod": "Dr. Arvind Gupta"},
    {"name": "Mathematics", "code": "MAT", "hod": "Dr. Sanjay Sharma"},
    {"name": "Physics", "code": "PHY", "hod": "Dr. Ashish Verma"}
]

programs_data = {
    "CSE": "B.Tech CSE",
    "IT": "B.Tech IT",
    "ECE": "B.Tech ECE",
    "EE": "B.Tech EE",
    "ME": "B.Tech ME",
    "CE": "B.Tech CE"
}

sections_data = [
    ("CSE", 1, "CSE-1A", 65), ("CSE", 1, "CSE-1B", 65), ("CSE", 2, "CSE-2A", 65), ("CSE", 2, "CSE-2B", 65),
    ("CSE", 3, "CSE-3A", 60), ("CSE", 3, "CSE-3B", 60), ("CSE", 4, "CSE-4A", 60), ("CSE", 4, "CSE-4B", 60),
    ("CSE", 5, "CSE-5A", 55), ("CSE", 5, "CSE-5B", 55), ("CSE", 6, "CSE-6A", 50), ("CSE", 6, "CSE-6B", 50),
    ("CSE", 7, "CSE-7A", 45), ("CSE", 8, "CSE-8A", 40),
    ("IT", 1, "IT-1A", 60), ("IT", 2, "IT-2A", 60), ("IT", 3, "IT-3A", 55), ("IT", 4, "IT-4A", 55),
    ("IT", 5, "IT-5A", 50), ("IT", 6, "IT-6A", 50), ("IT", 7, "IT-7A", 45), ("IT", 8, "IT-8A", 40),
    ("ECE", 1, "ECE-1A", 60), ("ECE", 2, "ECE-2A", 60), ("ECE", 3, "ECE-3A", 55), ("ECE", 4, "ECE-4A", 55),
    ("ECE", 5, "ECE-5A", 50), ("ECE", 6, "ECE-6A", 50), ("ECE", 7, "ECE-7A", 45), ("ECE", 8, "ECE-8A", 40),
    ("EE", 1, "EE-1A", 60), ("EE", 2, "EE-2A", 60), ("EE", 3, "EE-3A", 55), ("EE", 4, "EE-4A", 55),
    ("EE", 5, "EE-5A", 50), ("EE", 6, "EE-6A", 50), ("EE", 7, "EE-7A", 45), ("EE", 8, "EE-8A", 40),
    ("ME", 1, "ME-1A", 60), ("ME", 2, "ME-2A", 60), ("ME", 3, "ME-3A", 55), ("ME", 4, "ME-4A", 55),
    ("ME", 5, "ME-5A", 50), ("ME", 6, "ME-6A", 50), ("ME", 7, "ME-7A", 45), ("ME", 8, "ME-8A", 40),
    ("CE", 1, "CE-1A", 60), ("CE", 2, "CE-2A", 60), ("CE", 3, "CE-3A", 55), ("CE", 4, "CE-4A", 55),
    ("CE", 5, "CE-5A", 50), ("CE", 6, "CE-6A", 50), ("CE", 7, "CE-7A", 45), ("CE", 8, "CE-8A", 40)
]

rooms_data = [
    ("A101", "Theory", 60, True), ("A102", "Theory", 60, True), ("A103", "Theory", 60, True), ("A104", "Theory", 60, False),
    ("A201", "Theory", 65, True), ("A202", "Theory", 65, True), ("A203", "Theory", 65, False),
    ("B101", "Theory", 70, True), ("B102", "Theory", 70, True), ("B103", "Theory", 70, True),
    ("B201", "Theory", 80, True), ("B202", "Theory", 80, True), ("B203", "Theory", 80, False),
    ("C101", "Theory", 100, True), ("C102", "Theory", 100, True),
    ("Seminar Hall 1", "Theory", 120, True), ("Seminar Hall 2", "Theory", 150, True),
    ("Smart Classroom 1", "Theory", 60, True), ("Smart Classroom 2", "Theory", 60, True), ("Smart Classroom 3", "Theory", 60, True),
    ("CS Lab 1", "Laboratory", 35, True), ("CS Lab 2", "Laboratory", 35, True), ("CS Lab 3", "Laboratory", 40, True),
    ("Programming Lab", "Laboratory", 40, True), ("DBMS Lab", "Laboratory", 35, True), ("Network Lab", "Laboratory", 30, True),
    ("AI & ML Lab", "Laboratory", 35, True), ("Cloud Computing Lab", "Laboratory", 35, True),
    ("Digital Electronics Lab", "Laboratory", 30, True), ("Analog Electronics Lab", "Laboratory", 30, False),
    ("Embedded Systems Lab", "Laboratory", 30, True), ("Communication Lab", "Laboratory", 30, True),
    ("Electrical Machines Lab", "Laboratory", 35, True), ("Power Systems Lab", "Laboratory", 35, True), ("Control Systems Lab", "Laboratory", 30, False),
    ("CAD Lab", "Laboratory", 35, True), ("Manufacturing Lab", "Laboratory", 40, False), ("Workshop", "Laboratory", 45, False),
    ("Survey Lab", "Laboratory", 30, True), ("Concrete Lab", "Laboratory", 35, False), ("Material Testing Lab", "Laboratory", 30, True)
]

faculty_data = [
    # CSE
    ("Amit", "Sharma", "CSE001", "Professor", "CSE", ["Artificial Intelligence (CS601)", "Machine Learning (CS602)"]),
    ("Riya", "Gupta", "CSE002", "Associate Professor", "CSE", ["Database Management Systems (CS301)", "DBMS Lab (CSL301)"]),
    ("Rahul", "Mishra", "CSE003", "Assistant Professor", "CSE", ["Operating Systems (CS401)", "Operating Systems Lab (CSL401)"]),
    ("Sneha", "Verma", "CSE004", "Assistant Professor", "CSE", ["Computer Networks (CS402)", "Computer Networks Lab (CSL402)"]),
    ("Karan", "Singh", "CSE005", "Assistant Professor", "CSE", ["Data Structures (CS201)", "Data Structures Lab (CSL201)"]),
    ("Pankaj", "Jain", "CSE006", "Professor", "CSE", ["Software Engineering (CS501)", "Compiler Design (CS502)"]),
    ("Neeraj", "Saxena", "CSE007", "Assistant Professor", "CSE", ["Programming for Problem Solving (CS101)", "Programming Lab (CSL101)"]),
    ("Priya", "Agarwal", "CSE008", "Assistant Professor", "CSE", ["Object Oriented Programming (CS202)", "OOP Lab (CSL202)"]),
    # IT
    ("Neha", "Verma", "IT001", "Professor", "IT", ["Cloud Computing (IT401)", "Cloud Lab (ITL401)"]),
    ("Akash", "Gupta", "IT002", "Associate Professor", "IT", ["Web Technologies (IT201)", "Web Technology Lab (ITL201)"]),
    ("Sakshi", "Jain", "IT003", "Assistant Professor", "IT", ["Cyber Security (IT501)", "Data Mining (IT502)"]),
    ("Rohit", "Kumar", "IT004", "Assistant Professor", "IT", ["Programming Fundamentals (IT101)", "Database Systems (IT301)"]),
    # ECE
    ("Rajesh", "Singh", "ECE001", "Professor", "ECE", ["Digital Electronics (EC201)", "Digital Electronics Lab (ECL201)"]),
    ("Priya", "Gupta", "ECE002", "Associate Professor", "ECE", ["Analog Electronics (EC301)", "Analog Lab (ECL301)"]),
    ("Kunal", "Agarwal", "ECE003", "Assistant Professor", "ECE", ["Embedded Systems (EC501)", "Embedded Systems Lab (ECL501)"]),
    ("Saurabh", "Jain", "ECE004", "Assistant Professor", "ECE", ["Microprocessors (EC401)", "Communication Lab (ECL401)"]),
    # EE
    ("Pooja", "Saxena", "EE001", "Professor", "EE", ["Power Systems (EE301)", "Power System Lab (EEL301)"]),
    ("Ravi", "Singh", "EE002", "Associate Professor", "EE", ["Electrical Machines (EE201)", "Electrical Machines Lab (EEL201)"]),
    ("Tanya", "Gupta", "EE003", "Assistant Professor", "EE", ["Control Systems (EE401)", "Basic Electrical Engineering (EE101)"]),
    # ME
    ("Vivek", "Mishra", "ME001", "Professor", "ME", ["Thermodynamics (ME201)", "Manufacturing Processes (ME301)"]),
    ("Deepak", "Singh", "ME002", "Associate Professor", "ME", ["CAD/CAM (ME401)", "CAD Lab (MEL401)"]),
    ("Ankit", "Sharma", "ME003", "Assistant Professor", "ME", ["Engineering Mechanics (ME101)", "Manufacturing Lab (MEL301)"]),
    # CE
    ("Arvind", "Gupta", "CE001", "Professor", "CE", ["Structural Analysis (CE301)", "Concrete Technology (CE401)"]),
    ("Ritu", "Verma", "CE002", "Associate Professor", "CE", ["Surveying (CE201)", "Survey Lab (CEL201)"]),
    ("Mohit", "Singh", "CE003", "Assistant Professor", "CE", ["Engineering Graphics (CE101)", "Concrete Lab (CEL401)"]),
    # Math & Physics
    ("Sanjay", "Sharma", "MAT001", "Professor", "MAT", ["Engineering Mathematics I (MA101)", "Engineering Mathematics II (MA102)"]),
    ("Kavita", "Mishra", "MAT002", "Assistant Professor", "MAT", ["Engineering Mathematics I (MA101)"]),
    ("Ashish", "Verma", "PHY001", "Associate Professor", "PHY", ["Engineering Physics (PH101)", "Physics Lab (PHL101)"])
]

def extract_subject_details(sub_str):
    # e.g. "Artificial Intelligence (CS601)"
    match = re.search(r'(.*?)\s*\((.*?)\)', sub_str)
    if match:
        name = match.group(1).strip()
        code = match.group(2).strip()
    else:
        name = sub_str.strip()
        code = sub_str.strip()[:6].upper().replace(" ", "")
    
    # Try to extract semester from first digit in code (e.g. CS601 -> 6)
    sem = 1
    num_match = re.search(r'\d', code)
    if num_match:
        sem = int(num_match.group(0))
        
    # Determine type
    is_lab = "Lab" in name or "L" in code
    return name, code, sem, is_lab

async def seed_data():
    async with async_session() as db:
        print("Starting dataset insertion...")
        inst_id = uuid.UUID('11111111-1111-1111-1111-111111111111')
        bldg_id = uuid.UUID('22222222-2222-2222-2222-222222222222')
        
        dept_map = {}
        for d in departments_data:
            did = uuid.uuid4()
            db.add(Department(id=did, institution_id=inst_id, name=d["name"], code=d["code"], hod=d["hod"]))
            dept_map[d["code"]] = did
            
        prog_map = {}
        for dept_code, prog_name in programs_data.items():
            did = dept_map[dept_code]
            pid = uuid.uuid4()
            db.add(Program(id=pid, institution_id=inst_id, department_id=did, name=prog_name, code=prog_name.replace(" ", ""), duration_years=4, total_semesters=8))
            prog_map[dept_code] = pid
            
        sem_map = {} # (prog_id, sem_num) -> sem_id
        for dept_code, pid in prog_map.items():
            for i in range(1, 9):
                sid = uuid.uuid4()
                db.add(Semester(id=sid, institution_id=inst_id, program_id=pid, semester_number=i, type="Odd" if i%2 else "Even", start_date=date(2026,8,1), end_date=date(2026,12,15)))
                sem_map[(pid, i)] = sid
                
        # Sections
        for sec_dept, sec_sem, sec_name, sec_str in sections_data:
            if sec_dept in prog_map:
                pid = prog_map[sec_dept]
                sid = sem_map.get((pid, sec_sem))
                if sid:
                    db.add(Section(id=uuid.uuid4(), institution_id=inst_id, semester_id=sid, name=sec_name, student_strength=sec_str))
                    
        # Rooms
        for r_name, r_type, r_cap, r_proj in rooms_data:
            rtype = "Lab" if "Lab" in r_type or "Laboratory" in r_type else "Classroom"
            db.add(Room(id=uuid.uuid4(), institution_id=inst_id, building_id=bldg_id, room_number=r_name, capacity=r_cap, type=rtype, has_projector=r_proj, has_smart_board=False, department_id=dept_map["CSE"]))
            
        await db.commit()
        
        # Subjects and Faculty
        sub_map = {} # code -> id
        for f_first, f_last, f_code, f_desig, f_dept, f_subs in faculty_data:
            fac_id = uuid.uuid4()
            did = dept_map[f_dept]
            db.add(Faculty(id=fac_id, institution_id=inst_id, department_id=did, employee_code=f_code, first_name=f_first, last_name=f_last, designation=f_desig))
            
            for s_str in f_subs:
                s_name, s_code, s_sem, s_lab = extract_subject_details(s_str)
                if s_code not in sub_map:
                    sid = uuid.uuid4()
                    db.add(Subject(id=sid, institution_id=inst_id, department_id=did, code=s_code, name=s_name, semester=s_sem, type="Core", credits=2 if s_lab else 4, weekly_theory_hours=0 if s_lab else 3, weekly_lab_hours=2 if s_lab else 0))
                    sub_map[s_code] = sid
                
        await db.commit()
        
        # Faculty subject mappings
        for f_first, f_last, f_code, f_desig, f_dept, f_subs in faculty_data:
            f_res = await db.execute(select(Faculty.id).where(Faculty.employee_code == f_code))
            fac_id = f_res.scalars().first()
            if fac_id:
                for s_str in f_subs:
                    _, s_code, _, _ = extract_subject_details(s_str)
                    sub_id = sub_map[s_code]
                    await db.execute(faculty_subjects.insert().values({"faculty_id": fac_id, "subject_id": sub_id}))
        
        await db.commit()
        
        print("User dataset successfully seeded.")

if __name__ == "__main__":
    asyncio.run(seed_data())
