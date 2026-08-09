import uuid
from sqlalchemy import Column, String, Integer, ForeignKey, Time, DateTime
from sqlalchemy import Uuid as UUID
from datetime import datetime
from app.database import Base

class TimetableEntry(Base):
    __tablename__ = "timetable_entries"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    institution_id = Column(UUID(as_uuid=True), ForeignKey('institutions.id'), nullable=False)
    semester_id = Column(UUID(as_uuid=True), ForeignKey('semesters.id'), nullable=False)
    allocation_id = Column(UUID(as_uuid=True), ForeignKey('course_allocations.id'), nullable=False)
    room_id = Column(UUID(as_uuid=True), ForeignKey('rooms.id'), nullable=False)
    
    day_of_week = Column(String, nullable=False) # 'Monday', 'Tuesday', etc.
    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    deleted_at = Column(DateTime, nullable=True)

class SwapRequest(Base):
    __tablename__ = "swap_requests"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    requester_faculty_id = Column(UUID(as_uuid=True), ForeignKey('faculty.id'), nullable=False)
    target_faculty_id = Column(UUID(as_uuid=True), ForeignKey('faculty.id'), nullable=False)
    source_entry_id = Column(UUID(as_uuid=True), ForeignKey('timetable_entries.id'), nullable=False)
    target_entry_id = Column(UUID(as_uuid=True), ForeignKey('timetable_entries.id'), nullable=False)
    
    status = Column(String, default='PENDING') # PENDING, APPROVED, REJECTED
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
