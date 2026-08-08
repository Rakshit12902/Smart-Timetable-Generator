import sqlite3
db = sqlite3.connect('college_timetable.db')
res = db.execute('''
    SELECT t.id, t.allocation_id, c.subject_id, c.faculty_id
    FROM timetable_entries t
    JOIN course_allocations c ON t.allocation_id = c.id
    WHERE t.id IN ('02313cae4a6541409720d31ca4af575d', '0f2644870fdf4683a6dd6afd513d8b56')
''').fetchall()
print(res)
