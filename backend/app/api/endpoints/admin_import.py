from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import delete
from app.database import get_db
from app.api.deps import get_current_active_user
from app.models.user import User, RoleEnum
from app.models.core import Program, Semester, Section, Department
from app.models.infrastructure import Subject, Room
from app.models.faculty import Faculty
from app.models.scheduling import CourseAllocation
from app.models.timetable import TimetableEntry
import pandas as pd
import io

router = APIRouter()

@router.post("/import_excel", status_code=status.HTTP_200_OK)
async def import_excel(
    file: UploadFile = File(...),
    mode: str = Query("upsert", regex="^(replace|upsert)$"),
    target_entity: str = Query(None, description="Entity to import – if set, only the first sheet is processed"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    if current_user.role not in [RoleEnum.ADMIN, RoleEnum.SUPER_ADMIN, RoleEnum.DEPT_ADMIN]:
        raise HTTPException(status_code=403, detail="Not enough permissions")

    if not file.filename.endswith((".xlsx", ".xls")):
        raise HTTPException(status_code=400, detail="Invalid file format. Please upload an Excel file.")

    contents = await file.read()
    
    try:
        xls = pd.ExcelFile(io.BytesIO(contents))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to read Excel file: {str(e)}")

    summary = {
        "Programs": {"inserted": 0, "updated": 0, "errors": []},
        "Semesters": {"inserted": 0, "updated": 0, "errors": []},
        "Subjects": {"inserted": 0, "updated": 0, "errors": []},
        "Sections": {"inserted": 0, "updated": 0, "errors": []},
        "Faculty": {"inserted": 0, "updated": 0, "errors": []},
        "Rooms": {"inserted": 0, "updated": 0, "errors": []},
        "Allocations": {"inserted": 0, "updated": 0, "errors": []},
    }

    # Helper function to get clean dataframe
    def get_df(sheet_name):
        if target_entity and target_entity == sheet_name:
            if len(xls.sheet_names) > 0:
                df = pd.read_excel(xls, sheet_name=xls.sheet_names[0])
                df = df.where(pd.notnull(df), None)
                return df
            return None
        elif not target_entity and sheet_name in xls.sheet_names:
            df = pd.read_excel(xls, sheet_name=sheet_name)
            df = df.where(pd.notnull(df), None) # Replace NaN with None
            return df
        return None

    institution_id = current_user.institution_id
    if not institution_id:
        raise HTTPException(status_code=400, detail="User is not associated with any institution")

    # Pre-clear data if mode is "replace"
    if target_entity and mode == "replace":
        try:
            if target_entity == "Allocations":
                # Clear timetable entries first to avoid FK constraints
                await db.execute(delete(TimetableEntry).where(TimetableEntry.institution_id == institution_id))
                await db.execute(delete(CourseAllocation).where(CourseAllocation.institution_id == institution_id))
            elif target_entity == "Sections":
                q = delete(Section).where(Section.institution_id == institution_id)
                if current_user.department_id:
                    # Filter sections belonging to current department's programs
                    sem_subquery = select(Semester.id).join(Program, Semester.program_id == Program.id).where(Program.department_id == current_user.department_id)
                    q = q.where(Section.semester_id.in_(sem_subquery))
                await db.execute(q)
            elif target_entity == "Subjects":
                q = delete(Subject).where(Subject.institution_id == institution_id)
                if current_user.department_id:
                    q = q.where(Subject.department_id == current_user.department_id)
                await db.execute(q)
            elif target_entity == "Faculty":
                q = delete(Faculty).where(Faculty.institution_id == institution_id)
                if current_user.department_id:
                    q = q.where(Faculty.department_id == current_user.department_id)
                await db.execute(q)
            elif target_entity == "Rooms":
                q = delete(Room).where(Room.institution_id == institution_id)
                if current_user.department_id:
                    q = q.where(Room.department_id == current_user.department_id)
                await db.execute(q)
            elif target_entity == "Semesters":
                # Only delete semesters for current dept's programs if dept admin
                if current_user.department_id:
                    dept_prog_ids = await db.execute(
                        select(Program.id).where(Program.institution_id == institution_id, Program.department_id == current_user.department_id)
                    )
                    dept_prog_id_list = dept_prog_ids.scalars().all()
                    if dept_prog_id_list:
                        await db.execute(delete(Semester).where(Semester.institution_id == institution_id, Semester.program_id.in_(dept_prog_id_list)))
                else:
                    await db.execute(delete(Semester).where(Semester.institution_id == institution_id))
            elif target_entity == "Programs":
                q = delete(Program).where(Program.institution_id == institution_id)
                if current_user.department_id:
                    q = q.where(Program.department_id == current_user.department_id)
                await db.execute(q)
            await db.commit()
        except Exception as e:
            await db.rollback()
            raise HTTPException(status_code=400, detail=f"Cannot replace all {target_entity} because they are linked to other data. Please delete dependent data (like Allocations) first, or use 'Update Existing'.")

    # 1. Import Programs
    df_programs = get_df('Programs')
    if df_programs is not None:
        for idx, row in df_programs.iterrows():
            try:
                code = str(row.get('code'))
                name = str(row.get('name'))
                duration = int(row.get('duration_years', 4))
                semesters_count = int(row.get('total_semesters', 8))
                
                if not code or code == 'None':
                    continue

                # Resolve department for this row: Dept Admins ALWAYS import into their own dept
                prog_dept_id = current_user.department_id
                if not prog_dept_id:
                    dept_code_val = str(row.get('department_code', ''))
                    if dept_code_val and dept_code_val != 'None':
                        d_res = await db.execute(select(Department).where(Department.institution_id == institution_id, or_(Department.code == dept_code_val, Department.name == dept_code_val)))
                        d_obj = d_res.scalars().first()
                        if d_obj:
                            prog_dept_id = d_obj.id

                # Duplicate check scoped to department + institution
                q = select(Program).where(Program.institution_id == institution_id, Program.code == code)
                if prog_dept_id:
                    q = q.where(Program.department_id == prog_dept_id)
                res = await db.execute(q)
                existing = res.scalars().first()
                
                if existing:
                    if mode == "replace" or mode == "upsert":
                        existing.name = name
                        existing.duration_years = duration
                        existing.total_semesters = semesters_count
                        if prog_dept_id:
                            existing.department_id = prog_dept_id
                        summary["Programs"]["updated"] += 1
                else:
                    new_prog = Program(
                        institution_id=institution_id, 
                        code=code, 
                        name=name, 
                        duration_years=duration, 
                        total_semesters=semesters_count,
                        department_id=prog_dept_id
                    )
                    db.add(new_prog)
                    summary["Programs"]["inserted"] += 1
            except Exception as e:
                summary["Programs"]["errors"].append(f"Row {idx+2}: {str(e)}")
        await db.commit()

    # 2. Import Semesters
    df_sems = get_df('Semesters')
    if df_sems is not None:
        for idx, row in df_sems.iterrows():
            try:
                prog_code = str(row.get('program_code'))
                sem_num = int(row.get('semester_number'))
                sem_type = str(row.get('type', 'Odd'))
                
                if not prog_code or prog_code == 'None':
                    continue
                    
                p_query = select(Program).where(Program.institution_id == institution_id, Program.code == prog_code)
                if current_user.department_id:
                    p_query = p_query.where(Program.department_id == current_user.department_id)
                res = await db.execute(p_query)
                prog = res.scalars().first()
                if not prog:
                    summary["Semesters"]["errors"].append(f"Row {idx+2}: Program {prog_code} not found")
                    continue

                res = await db.execute(select(Semester).where(Semester.institution_id == institution_id, Semester.program_id == prog.id, Semester.semester_number == sem_num))
                existing = res.scalars().first()
                
                if existing:
                    if mode == "replace" or mode == "upsert":
                        existing.type = sem_type
                        summary["Semesters"]["updated"] += 1
                else:
                    new_sem = Semester(institution_id=institution_id, program_id=prog.id, semester_number=sem_num, type=sem_type)
                    db.add(new_sem)
                    summary["Semesters"]["inserted"] += 1
            except Exception as e:
                summary["Semesters"]["errors"].append(f"Row {idx+2}: {str(e)}")
        await db.commit()

    # 3. Import Subjects
    df_subs = get_df('Subjects')
    if df_subs is not None:
        for idx, row in df_subs.iterrows():
            try:
                code = str(row.get('code'))
                name = str(row.get('name'))
                sem_num = int(row.get('semester', 1))
                type_val = str(row.get('type', 'Theory'))
                credits = int(row.get('credits', 3))
                lectures = int(row.get('lecture_hours', 0))
                tutorials = int(row.get('tutorial_hours', 0))
                practicals = int(row.get('practical_hours', 0))
                dept_code = str(row.get('department_code'))
                prog_code = str(row.get('program_code'))

                if not code or code == 'None':
                    continue
                    
                dept_id = current_user.department_id
                if not dept_id and dept_code and dept_code != 'None':
                    res = await db.execute(select(Department).where(Department.institution_id == institution_id, or_(Department.code == dept_code, Department.name == dept_code)))
                    d = res.scalars().first()
                    if d:
                        dept_id = d.id
                
                if not dept_id:
                     summary["Subjects"]["errors"].append(f"Row {idx+2}: Department required")
                     continue

                prog_id = None
                if prog_code and prog_code != 'None':
                    p_query = select(Program).where(Program.institution_id == institution_id, Program.code == prog_code)
                    if dept_id:
                        p_query = p_query.where(Program.department_id == dept_id)
                    p_res = await db.execute(p_query)
                    p_obj = p_res.scalars().first()
                    if p_obj:
                        prog_id = p_obj.id

                q_sub = select(Subject).where(Subject.institution_id == institution_id, Subject.code == code)
                if dept_id:
                    q_sub = q_sub.where(Subject.department_id == dept_id)
                res = await db.execute(q_sub)
                existing = res.scalars().first()
                
                if existing:
                    if mode == "replace" or mode == "upsert":
                        existing.name = name
                        existing.semester = sem_num
                        existing.type = type_val
                        existing.credits = credits
                        existing.lecture_hours = lectures
                        existing.tutorial_hours = tutorials
                        existing.practical_hours = practicals
                        existing.department_id = dept_id
                        if prog_id: existing.program_id = prog_id
                        summary["Subjects"]["updated"] += 1
                else:
                    new_sub = Subject(
                        institution_id=institution_id, department_id=dept_id, program_id=prog_id, code=code, name=name, 
                        semester=sem_num, type=type_val, credits=credits, lecture_hours=lectures, 
                        tutorial_hours=tutorials, practical_hours=practicals
                    )
                    db.add(new_sub)
                    summary["Subjects"]["inserted"] += 1
            except Exception as e:
                summary["Subjects"]["errors"].append(f"Row {idx+2}: {str(e)}")
        await db.commit()

    # 4. Import Sections
    df_secs = get_df('Sections')
    if df_secs is not None:
        for idx, row in df_secs.iterrows():
            try:
                name = str(row.get('name')) if row.get('name') is not None else None
                prog_code = str(row.get('program_code')) if row.get('program_code') is not None else None
                
                if not name or name == 'None':
                    summary["Sections"]["errors"].append(f"Row {idx+2}: Section name is missing")
                    continue
                if not prog_code or prog_code == 'None':
                    summary["Sections"]["errors"].append(f"Row {idx+2}: Program code is missing")
                    continue

                sem_num_val = row.get('semester_number')
                if sem_num_val is None:
                    summary["Sections"]["errors"].append(f"Row {idx+2}: Semester number is missing")
                    continue
                try:
                    sem_num = int(sem_num_val)
                except (ValueError, TypeError):
                    summary["Sections"]["errors"].append(f"Row {idx+2}: Invalid semester number '{sem_num_val}'")
                    continue

                strength_val = row.get('student_strength')
                try:
                    strength = int(strength_val) if strength_val is not None else 60
                except (ValueError, TypeError):
                    strength = 60

                p_query = select(Program).where(Program.institution_id == institution_id, Program.code == prog_code)
                if current_user.department_id:
                    p_query = p_query.where(Program.department_id == current_user.department_id)
                res = await db.execute(p_query)
                prog = res.scalars().first()
                if not prog:
                    summary["Sections"]["errors"].append(f"Row {idx+2}: Program '{prog_code}' not found in database")
                    continue
                    
                res = await db.execute(select(Semester).where(Semester.institution_id == institution_id, Semester.program_id == prog.id, Semester.semester_number == sem_num))
                sem = res.scalars().first()
                if not sem:
                    summary["Sections"]["errors"].append(f"Row {idx+2}: Semester {sem_num} not found for Program '{prog_code}'")
                    continue

                res = await db.execute(select(Section).where(Section.institution_id == institution_id, Section.semester_id == sem.id, Section.name == name))
                existing = res.scalars().first()
                
                if existing:
                    if mode == "replace" or mode == "upsert":
                        existing.student_strength = strength
                        if not existing.user_id:
                            import uuid
                            new_user = User(
                                email=f"section_{uuid.uuid4().hex[:8]}@example.com",
                                first_name=name,
                                last_name="(Section)",
                                role=RoleEnum.STUDENT,
                                institution_id=institution_id,
                                is_active=True
                            )
                            db.add(new_user)
                            await db.flush() # get user ID
                            existing.user_id = new_user.id
                        summary["Sections"]["updated"] += 1
                else:
                    import uuid
                    new_user = User(
                        email=f"section_{uuid.uuid4().hex[:8]}@example.com",
                        first_name=name,
                        last_name="(Section)",
                        role=RoleEnum.STUDENT,
                        institution_id=institution_id,
                        is_active=True
                    )
                    db.add(new_user)
                    await db.flush() # get user ID

                    new_sec = Section(institution_id=institution_id, semester_id=sem.id, name=name, student_strength=strength, user_id=new_user.id)
                    db.add(new_sec)
                    summary["Sections"]["inserted"] += 1
            except Exception as e:
                summary["Sections"]["errors"].append(f"Row {idx+2}: {str(e)}")
        await db.commit()

    # 5. Import Faculty
    df_fac = get_df('Faculty')
    if df_fac is not None:
        for idx, row in df_fac.iterrows():
            try:
                emp_code = str(row.get('employee_code'))
                fname = str(row.get('first_name'))
                lname = str(row.get('last_name'))
                email = str(row.get('email', ''))
                dept_code = str(row.get('department_code'))
                desig = str(row.get('designation', ''))
                
                if not emp_code or emp_code == 'None':
                    continue

                dept_id = current_user.department_id
                if not dept_id and dept_code and dept_code != 'None':
                    res = await db.execute(select(Department).where(Department.institution_id == institution_id, or_(Department.code == dept_code, Department.name == dept_code)))
                    d = res.scalars().first()
                    if d:
                        dept_id = d.id

                if not dept_id:
                     summary["Faculty"]["errors"].append(f"Row {idx+2}: Department required")
                     continue

                q_fac = select(Faculty).where(Faculty.institution_id == institution_id, Faculty.employee_code == emp_code)
                if dept_id:
                    q_fac = q_fac.where(Faculty.department_id == dept_id)
                res = await db.execute(q_fac)
                existing = res.scalars().first()
                
                if existing:
                    if mode == "replace" or mode == "upsert":
                        existing.first_name = fname
                        existing.last_name = lname
                        if email and email != 'None': existing.email = email
                        existing.department_id = dept_id
                        if desig and desig != 'None': existing.designation = desig
                        if email and email != 'None' and not existing.user_id:
                            # Create linked user if not linked
                            user_exists = await db.execute(select(User).where(User.email == email))
                            u_rec = user_exists.scalars().first()
                            if not u_rec:
                                new_u = User(email=email, first_name=fname, last_name=lname, role=RoleEnum.FACULTY, institution_id=institution_id, department_id=dept_id)
                                db.add(new_u)
                                await db.flush()
                                existing.user_id = new_u.id
                            else:
                                existing.user_id = u_rec.id
                        summary["Faculty"]["updated"] += 1
                else:
                    user_id = None
                    if email and email != 'None':
                        user_exists = await db.execute(select(User).where(User.email == email))
                        u_rec = user_exists.scalars().first()
                        if not u_rec:
                            new_u = User(email=email, first_name=fname, last_name=lname, role=RoleEnum.FACULTY, institution_id=institution_id, department_id=dept_id)
                            db.add(new_u)
                            await db.flush()
                            user_id = new_u.id
                        else:
                            user_id = u_rec.id

                    new_fac = Faculty(institution_id=institution_id, department_id=dept_id, user_id=user_id, employee_code=emp_code, first_name=fname, last_name=lname, email=(email if email != 'None' else None), designation=(desig if desig != 'None' else None))
                    db.add(new_fac)
                    summary["Faculty"]["inserted"] += 1
            except Exception as e:
                summary["Faculty"]["errors"].append(f"Row {idx+2}: {str(e)}")
        await db.commit()

    # 6. Import Rooms
    df_rooms = get_df('Rooms')
    if df_rooms is not None:
        for idx, row in df_rooms.iterrows():
            try:
                r_num = str(row.get('room_number'))
                cap = int(row.get('capacity', 60))
                rtype = str(row.get('type', 'Theory'))
                b_name = str(row.get('building_name', 'Main'))
                dept_code = str(row.get('department_code'))
                
                if not r_num or r_num == 'None':
                    continue

                dept_id = current_user.department_id
                if not dept_id and dept_code and dept_code != 'None':
                    res = await db.execute(select(Department).where(Department.institution_id == institution_id, or_(Department.code == dept_code, Department.name == dept_code)))
                    d = res.scalars().first()
                    if d:
                        dept_id = d.id

                from app.models.infrastructure import Building
                res = await db.execute(select(Building).where(Building.institution_id == institution_id, Building.name == b_name))
                bldg = res.scalars().first()
                if not bldg:
                    bldg = Building(institution_id=institution_id, name=b_name)
                    db.add(bldg)
                    await db.commit()
                    await db.refresh(bldg)

                q_rm = select(Room).where(Room.institution_id == institution_id, Room.room_number == r_num)
                if dept_id:
                    q_rm = q_rm.where(Room.department_id == dept_id)
                res = await db.execute(q_rm)
                existing = res.scalars().first()
                
                if existing:
                    if mode == "replace" or mode == "upsert":
                        existing.capacity = cap
                        existing.type = rtype
                        existing.building_id = bldg.id
                        if dept_id: existing.department_id = dept_id
                        summary["Rooms"]["updated"] += 1
                else:
                    new_room = Room(institution_id=institution_id, building_id=bldg.id, department_id=dept_id, room_number=r_num, capacity=cap, type=rtype)
                    db.add(new_room)
                    summary["Rooms"]["inserted"] += 1
            except Exception as e:
                summary["Rooms"]["errors"].append(f"Row {idx+2}: {str(e)}")
        await db.commit()

    # 7. Import Allocations
    df_alloc = get_df('Allocations')
    if df_alloc is not None:
        for idx, row in df_alloc.iterrows():
            try:
                emp_code = str(row.get('faculty_code')).strip() if row.get('faculty_code') is not None else None
                sub_code = str(row.get('subject_code')).strip() if row.get('subject_code') is not None else None
                sec_name = str(row.get('section_name')).strip() if row.get('section_name') is not None else None
                prog_code = str(row.get('program_code')).strip() if row.get('program_code') is not None else None
                
                if not emp_code or emp_code == 'None':
                    summary["Allocations"]["errors"].append(f"Row {idx+2}: Faculty code is missing")
                    continue
                if not sub_code or sub_code == 'None':
                    summary["Allocations"]["errors"].append(f"Row {idx+2}: Subject code is missing")
                    continue
                if not sec_name or sec_name == 'None':
                    summary["Allocations"]["errors"].append(f"Row {idx+2}: Section name is missing")
                    continue
                if not prog_code or prog_code == 'None':
                    summary["Allocations"]["errors"].append(f"Row {idx+2}: Program code is missing")
                    continue

                sem_num_val = row.get('semester_number')
                if sem_num_val is None:
                    summary["Allocations"]["errors"].append(f"Row {idx+2}: Semester number is missing")
                    continue
                try:
                    sem_num = int(sem_num_val)
                except (ValueError, TypeError):
                    summary["Allocations"]["errors"].append(f"Row {idx+2}: Invalid semester number '{sem_num_val}'")
                    continue

                fac_q = select(Faculty.id).where(Faculty.institution_id == institution_id, Faculty.employee_code == emp_code)
                if current_user.department_id:
                    fac_q = fac_q.where(Faculty.department_id == current_user.department_id)
                res = await db.execute(fac_q)
                fac_id = res.scalar()
                if not fac_id:
                    summary["Allocations"]["errors"].append(f"Row {idx+2}: Faculty '{emp_code}' not found")
                    continue
                
                sub_q = select(Subject.id).where(Subject.institution_id == institution_id, Subject.code == sub_code)
                if current_user.department_id:
                    sub_q = sub_q.where(Subject.department_id == current_user.department_id)
                res = await db.execute(sub_q)
                sub_id = res.scalar()
                if not sub_id:
                    summary["Allocations"]["errors"].append(f"Row {idx+2}: Subject '{sub_code}' not found")
                    continue

                p_q = select(Program.id).where(Program.institution_id == institution_id, Program.code == prog_code)
                if current_user.department_id:
                    p_q = p_q.where(Program.department_id == current_user.department_id)
                res = await db.execute(p_q)
                prog_id = res.scalar()
                if not prog_id:
                    summary["Allocations"]["errors"].append(f"Row {idx+2}: Program '{prog_code}' not found")
                    continue

                res = await db.execute(select(Semester.id).where(Semester.institution_id == institution_id, Semester.program_id == prog_id, Semester.semester_number == sem_num))
                sem_id = res.scalar()
                if not sem_id:
                    summary["Allocations"]["errors"].append(f"Row {idx+2}: Semester {sem_num} not found for Program '{prog_code}'")
                    continue

                res = await db.execute(select(Section.id).where(Section.institution_id == institution_id, Section.semester_id == sem_id, Section.name == sec_name))
                sec_id = res.scalar()
                if not sec_id:
                    summary["Allocations"]["errors"].append(f"Row {idx+2}: Section '{sec_name}' not found for Semester {sem_num}")
                    continue

                res = await db.execute(select(CourseAllocation).where(CourseAllocation.institution_id == institution_id, CourseAllocation.semester_id == sem_id, CourseAllocation.faculty_id == fac_id, CourseAllocation.subject_id == sub_id, CourseAllocation.section_id == sec_id))
                existing = res.scalars().first()
                
                if existing:
                    if mode == "replace" or mode == "upsert":
                        summary["Allocations"]["updated"] += 1
                else:
                    new_alloc = CourseAllocation(institution_id=institution_id, semester_id=sem_id, faculty_id=fac_id, subject_id=sub_id, section_id=sec_id)
                    db.add(new_alloc)
                    summary["Allocations"]["inserted"] += 1
            except Exception as e:
                summary["Allocations"]["errors"].append(f"Row {idx+2}: {str(e)}")
        await db.commit()

    return {"summary": summary, "message": "Import completed"}

from fastapi.responses import StreamingResponse

@router.get("/sample_excel")
async def get_sample_excel(
    entity: str = Query(..., description="Entity to get sample for"),
    current_user: User = Depends(get_current_active_user),
):
    # Only admins, super admins, and department admins can download sample templates
    if current_user.role not in [RoleEnum.ADMIN, RoleEnum.SUPER_ADMIN, RoleEnum.DEPT_ADMIN]:
        raise HTTPException(status_code=403, detail="Insufficient permissions to download sample Excel")
    output = io.BytesIO()
    with pd.ExcelWriter(output, engine='openpyxl') as writer:
        if entity == 'Programs':
            pd.DataFrame([{'code': 'BTECH', 'name': 'Bachelor of Technology', 'duration_years': 4, 'total_semesters': 8}]).to_excel(writer, sheet_name='Programs', index=False)
        elif entity == 'Semesters':
            pd.DataFrame([{'program_code': 'BTECH', 'semester_number': 1, 'type': 'Odd'}]).to_excel(writer, sheet_name='Semesters', index=False)
        elif entity == 'Subjects':
            pd.DataFrame([{'code': 'CS101', 'name': 'Intro to CS', 'program_code': 'BTECH', 'semester': 1, 'type': 'Theory', 'credits': 3, 'lecture_hours': 3, 'tutorial_hours': 0, 'practical_hours': 0, 'department_code': 'CSE'}]).to_excel(writer, sheet_name='Subjects', index=False)
        elif entity == 'Sections':
            pd.DataFrame([{'name': 'A', 'program_code': 'BTECH', 'semester_number': 1, 'student_strength': 60}]).to_excel(writer, sheet_name='Sections', index=False)
        elif entity == 'Faculty':
            pd.DataFrame([{'employee_code': 'F001', 'first_name': 'John', 'last_name': 'Doe', 'email': 'john@example.com', 'department_code': 'CSE', 'designation': 'Professor'}]).to_excel(writer, sheet_name='Faculty', index=False)
        elif entity == 'Rooms':
            pd.DataFrame([{'room_number': '101', 'capacity': 60, 'type': 'Theory', 'building_name': 'Main', 'department_code': 'CSE'}]).to_excel(writer, sheet_name='Rooms', index=False)
        elif entity == 'Allocations':
            pd.DataFrame([{'faculty_code': 'F001', 'subject_code': 'CS101', 'section_name': 'A', 'semester_number': 1, 'program_code': 'BTECH'}]).to_excel(writer, sheet_name='Allocations', index=False)
        else:
            pd.DataFrame([{'info': 'Invalid entity'}]).to_excel(writer, sheet_name='Error', index=False)

    output.seek(0)
    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename=sample_{entity.lower()}.xlsx"}
    )
