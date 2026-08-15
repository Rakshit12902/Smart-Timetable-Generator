import sqlite3
conn = sqlite3.connect("college_timetable.db")
print(conn.cursor().execute("SELECT id, email, role FROM users WHERE email='rakshitkatiyar808@gmail.com'").fetchall())
print("All Super Admins:")
print(conn.cursor().execute("SELECT id, email, role FROM users WHERE role='SUPER_ADMIN' OR role='SuperAdmin'").fetchall())
