import sqlite3

conn = sqlite3.connect('college_timetable.db')
c = conn.cursor()
c.execute("UPDATE users SET role = 'SUPER_ADMIN' WHERE role = 'SuperAdmin'")
conn.commit()
print(f"Updated {c.rowcount} rows")
conn.close()
