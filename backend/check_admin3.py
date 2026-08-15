import sqlite3
conn = sqlite3.connect('college_timetable.db')
user_id = conn.execute('SELECT id FROM users WHERE email="rakshitkatiyar9@gmail.com"').fetchone()[0]
print(conn.execute('SELECT id, hod FROM departments').fetchall())
