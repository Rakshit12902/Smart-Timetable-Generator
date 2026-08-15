import sqlite3
conn = sqlite3.connect('college_timetable.db')
user_id = conn.execute('SELECT id FROM users WHERE email="rakshitkatiyar9@gmail.com"').fetchone()[0]
print(conn.execute(f'SELECT department_id FROM faculty WHERE user_id="{user_id}"').fetchall())
