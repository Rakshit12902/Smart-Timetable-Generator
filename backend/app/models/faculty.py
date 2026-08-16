import uuid
from sqlalchemy import Column, String, Integer, Date, Boolean, ForeignKey, Time
from sqlalchemy import Uuid as UUID
from datetime import datetime
from sqlalchemy import DateTime, Table
from app.database import Base

faculty_subjects = Table(
    'faculty_subjects',
    Base.metadata,
    Column('faculty_id', UUID(as_uuid=True), ForeignKey('faculty.id'), primary_key=True),
    Column('subject_id', UUID(as_uuid=True), ForeignKey('subjects.id'), primary_key=True)
)

class Faculty(Base):
    __tablename__ = "faculty"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    institution_id = Column(UUID(as_uuid=True), ForeignKey('institutions.id'), nullable=False)
    department_id = Column(UUID(as_uuid=True), ForeignKey('departments.id'), nullable=False)
    user_id = Column(UUID(as_uuid=True), ForeignKey('users.id'), nullable=True)
    employee_code = Column(String(100), nullable=False)
    email = Column(String(255), nullable=True)
    first_name = Column(String(100), nullable=False)
    last_name = Column(String(100), nullable=False)
    designation = Column(String(100))
    specialization = Column(String(255), nullable=True)
    phone = Column(String(20), nullable=True)
    highest_qualification = Column(String(255), nullable=True)
    min_weekly_hours = Column(Integer, default=0)
    max_weekly_hours = Column(Integer, default=40)
    max_daily_hours = Column(Integer, default=5)
    max_consecutive_hours = Column(Integer, default=2)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    deleted_at = Column(DateTime, nullable=True)

class FacultyAvailability(Base):
    __tablename__ = "faculty_availability"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    faculty_id = Column(UUID(as_uuid=True), ForeignKey('faculty.id'), nullable=False)
    day_of_week = Column(Integer, nullable=False) # 0=Monday
    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    deleted_at = Column(DateTime, nullable=True)
