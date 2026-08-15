import sqlite3

conn = sqlite3.connect('college_timetable.db')
c = conn.cursor()
c.execute("DROP TABLE IF EXISTS audit_logs")
conn.commit()
conn.close()
