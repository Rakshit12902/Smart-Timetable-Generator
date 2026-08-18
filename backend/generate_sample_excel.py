import pandas as pd

def generate_sample():
    programs = pd.DataFrame([
        {'code': 'BTECH', 'name': 'Bachelor of Technology', 'duration_years': 4, 'total_semesters': 8},
        {'code': 'MTECH', 'name': 'Master of Technology', 'duration_years': 2, 'total_semesters': 4},
    ])
    
    semesters = pd.DataFrame([
        {'program_code': 'BTECH', 'semester_number': 1, 'type': 'Odd'},
        {'program_code': 'BTECH', 'semester_number': 2, 'type': 'Even'},
    ])
    
    subjects = pd.DataFrame([
        {'code': 'CS101', 'name': 'Intro to CS', 'semester': 1, 'type': 'Theory', 'credits': 3, 'department_code': 'CSE'},
        {'code': 'CS102', 'name': 'Data Structures', 'semester': 2, 'type': 'Theory', 'credits': 4, 'department_code': 'CSE'},
    ])
    
    sections = pd.DataFrame([
        {'name': 'A', 'program_code': 'BTECH', 'semester_number': 1, 'student_strength': 60},
        {'name': 'B', 'program_code': 'BTECH', 'semester_number': 1, 'student_strength': 60},
    ])
    
    faculty = pd.DataFrame([
        {'employee_code': 'F001', 'first_name': 'John', 'last_name': 'Doe', 'email': 'john.doe@example.com', 'department_code': 'CSE', 'designation': 'Professor'},
        {'employee_code': 'F002', 'first_name': 'Jane', 'last_name': 'Smith', 'email': 'jane.smith@example.com', 'department_code': 'CSE', 'designation': 'Assistant Professor'},
    ])
    
    rooms = pd.DataFrame([
        {'room_number': '101', 'capacity': 60, 'type': 'Theory', 'building_name': 'Main Block'},
        {'room_number': '102', 'capacity': 30, 'type': 'Laboratory', 'building_name': 'Main Block'},
    ])
    
    allocations = pd.DataFrame([
        {'faculty_code': 'F001', 'subject_code': 'CS101', 'section_name': 'A', 'semester_number': 1, 'program_code': 'BTECH'},
        {'faculty_code': 'F002', 'subject_code': 'CS101', 'section_name': 'B', 'semester_number': 1, 'program_code': 'BTECH'},
    ])
    
    with pd.ExcelWriter('sample_import.xlsx') as writer:
        programs.to_excel(writer, sheet_name='Programs', index=False)
        semesters.to_excel(writer, sheet_name='Semesters', index=False)
        subjects.to_excel(writer, sheet_name='Subjects', index=False)
        sections.to_excel(writer, sheet_name='Sections', index=False)
        faculty.to_excel(writer, sheet_name='Faculty', index=False)
        rooms.to_excel(writer, sheet_name='Rooms', index=False)
        allocations.to_excel(writer, sheet_name='Allocations', index=False)

if __name__ == '__main__':
    generate_sample()
    print("Created sample_import.xlsx")
