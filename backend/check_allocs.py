import sqlite3
db = sqlite3.connect('college_timetable.db')
res = db.execute('''
    SELECT id, section_id
    FROM course_allocations
    WHERE id IN ('4e36b3cc959345bf8b2ed8a202e886b4', '483c1a7e4eca48c594ef834ee853215c')
''').fetchall()
print(res)
