import sqlite3
conn = sqlite3.connect('college_timetable.db')
print(conn.execute('SELECT email FROM users WHERE role="ADMIN"').fetchall())
