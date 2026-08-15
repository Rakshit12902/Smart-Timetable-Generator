import sqlite3
conn = sqlite3.connect('college_timetable.db')
print(conn.execute('SELECT email, role FROM users WHERE email=''rakshitkatiyar808@gmail.com''').fetchall())
