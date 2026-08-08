import uuid
from sqlalchemy import Column, String, Integer, Date, Boolean, ForeignKey, Time
from sqlalchemy import Uuid as UUID
from datetime import datetime
from sqlalchemy import DateTime
from app.database import Base

class CourseAllocation(Base):
    __tablename__ = "course_allocations"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    institution_id = Column(UUID(as_uuid=True), ForeignKey('institutions.id'), nullable=False)
    semester_id = Column(UUID(as_uuid=True), ForeignKey('semesters.id'), nullable=False)
    faculty_id = Column(UUID(as_uuid=True), ForeignKey('faculty.id'), nullable=False)
    subject_id = Column(UUID(as_uuid=True), ForeignKey('subjects.id'), nullable=False)
    section_id = Column(UUID(as_uuid=True), ForeignKey('sections.id'), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    deleted_at = Column(DateTime, nullable=True)
