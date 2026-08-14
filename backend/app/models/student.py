import uuid
from sqlalchemy import Column, String, ForeignKey
from sqlalchemy import Uuid as UUID
from datetime import datetime
from sqlalchemy import DateTime
from app.database import Base

class Student(Base):
    __tablename__ = "students"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    institution_id = Column(UUID(as_uuid=True), ForeignKey('institutions.id'), nullable=False)
    user_id = Column(UUID(as_uuid=True), ForeignKey('users.id'), nullable=True)
    section_id = Column(UUID(as_uuid=True), ForeignKey('sections.id'), nullable=True)
    roll_number = Column(String(100), nullable=False)
    email = Column(String(255), nullable=True)
    first_name = Column(String(100), nullable=False)
    last_name = Column(String(100), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    deleted_at = Column(DateTime, nullable=True)
