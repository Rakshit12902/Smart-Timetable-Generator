from sqlalchemy import Column, String, Integer, JSON, ForeignKey, DateTime
import uuid
from datetime import datetime
from app.database import Base

class FacultyPreference(Base):
    __tablename__ = 'faculty_preferences'
    
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    institution_id = Column(String(36), ForeignKey('institutions.id'), nullable=True)
    faculty_id = Column(String(36), ForeignKey('faculty.id', ondelete='CASCADE'), index=True, nullable=False, unique=True)
    
    # Store preferred and unpreferred slots as JSON arrays.
    # Format: [{"day": "Monday", "start_time": "09:00"}, ...]
    preferred_slots = Column(JSON, default=list)
    unpreferred_slots = Column(JSON, default=list)
    
    max_daily_hours = Column(Integer, default=4)
    max_consecutive_hours = Column(Integer, default=2)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
