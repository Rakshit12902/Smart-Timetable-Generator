from .user import User, RoleEnum
from .core import Institution, Department, Program, Semester, Section
from .faculty import Faculty, FacultyAvailability, faculty_subjects
from .student import Student
from .infrastructure import Building, Room, Subject
from .scheduling import CourseAllocation
from app.models.timetable import TimetableEntry, SwapRequest
from app.models.notification import Notification
from app.models.faculty_preferences import FacultyPreference

# Expose models for Alembic base
__all__ = [
    "User",
    "Department",
    "Semester",
    "Section",
    "Room",
    "Subject",
    "Faculty",
    "Student",
    "CourseAllocation",
    "TimetableEntry",
    "Notification",
    "FacultyPreference",
    "SwapRequest",
]
