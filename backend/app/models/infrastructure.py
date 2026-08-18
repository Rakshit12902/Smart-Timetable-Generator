import uuid
from sqlalchemy import Column, String, Integer, Boolean, ForeignKey
from sqlalchemy import Uuid as UUID
from datetime import datetime
from sqlalchemy import DateTime
from app.database import Base

class Building(Base):
    __tablename__ = "buildings"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    institution_id = Column(UUID(as_uuid=True), ForeignKey('institutions.id'), nullable=False)
    name = Column(String(100), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    deleted_at = Column(DateTime, nullable=True)

class Room(Base):
    __tablename__ = "rooms"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    institution_id = Column(UUID(as_uuid=True), ForeignKey('institutions.id'), nullable=False)
    building_id = Column(UUID(as_uuid=True), ForeignKey('buildings.id'), nullable=False)
    room_number = Column(String(50), nullable=False)
    capacity = Column(Integer, nullable=False)
    type = Column(String(50)) # Theory, Laboratory, Seminar
    has_projector = Column(Boolean, default=False)
    has_smart_board = Column(Boolean, default=False)
    building_name = Column(String(100), nullable=True)
    department_id = Column(UUID(as_uuid=True), ForeignKey('departments.id'), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    deleted_at = Column(DateTime, nullable=True)

class Subject(Base):
    __tablename__ = "subjects"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    institution_id = Column(UUID(as_uuid=True), ForeignKey('institutions.id'), nullable=False)
    department_id = Column(UUID(as_uuid=True), ForeignKey('departments.id'), nullable=False)
    program_id = Column(UUID(as_uuid=True), ForeignKey('programs.id'), nullable=True)
    code = Column(String(50), nullable=False)
    name = Column(String(255), nullable=False)
    semester = Column(Integer, nullable=False, default=1)
    type = Column(String(50), nullable=False, default='Theory')
    credits = Column(Integer, nullable=False)
    lecture_hours = Column(Integer, default=0)
    tutorial_hours = Column(Integer, default=0)
    practical_hours = Column(Integer, default=0)
    lab_block_size = Column(Integer, default=2)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    deleted_at = Column(DateTime, nullable=True)
