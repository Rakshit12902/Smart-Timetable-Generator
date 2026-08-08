import sqlite3
db = sqlite3.connect('college_timetable.db')
print(db.execute("SELECT id, room_id FROM timetable_entries WHERE id IN ('02313cae4a6541409720d31ca4af575d', '0f2644870fdf4683a6dd6afd513d8b56')").fetchall())
