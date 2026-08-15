import sqlite3
conn = sqlite3.connect('college_timetable.db')
dept_id = conn.execute('SELECT id FROM departments LIMIT 1').fetchone()[0]
conn.execute(f'UPDATE users SET department_id="{dept_id}" WHERE email="rakshitkatiyar9@gmail.com"')
conn.commit()
