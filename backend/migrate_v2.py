import sqlite3
import os

db_path = os.path.join(os.path.dirname(__file__), "college_timetable.db")

def migrate():
    if not os.path.exists(db_path):
        print(f"Database file not found at {db_path}")
        return

    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()

    # Add columns to subjects if not present
    cursor.execute("PRAGMA table_info(subjects);")
    sub_cols = [col[1] for col in cursor.fetchall()]
    if "lab_block_size" not in sub_cols:
        print("Adding lab_block_size column to subjects table...")
        cursor.execute("ALTER TABLE subjects ADD COLUMN lab_block_size INTEGER DEFAULT 2;")

    # Add columns to faculty if not present
    cursor.execute("PRAGMA table_info(faculty);")
    fac_cols = [col[1] for col in cursor.fetchall()]
    if "max_daily_hours" not in fac_cols:
        print("Adding max_daily_hours column to faculty table...")
        cursor.execute("ALTER TABLE faculty ADD COLUMN max_daily_hours INTEGER DEFAULT 5;")
    if "max_consecutive_hours" not in fac_cols:
        print("Adding max_consecutive_hours column to faculty table...")
        cursor.execute("ALTER TABLE faculty ADD COLUMN max_consecutive_hours INTEGER DEFAULT 2;")

    conn.commit()
    conn.close()
    print("Database migration completed successfully!")

if __name__ == "__main__":
    migrate()
