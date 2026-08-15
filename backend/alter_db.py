import sqlite3
conn = sqlite3.connect('college_timetable.db')
conn.execute('ALTER TABLE users ADD COLUMN department_id CHAR(32) REFERENCES departments(id)')
conn.commit()
