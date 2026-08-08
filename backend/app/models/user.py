import uuid
from sqlalchemy import Column, String, Boolean, Enum
from sqlalchemy import Uuid as UUID
from datetime import datetime
from sqlalchemy import DateTime
import enum
from app.database import Base

class RoleEnum(str, enum.Enum):
    DEPT_ADMIN = "DEPT_ADMIN"
    FACULTY = "FACULTY"
    STUDENT = "STUDENT"

class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String, unique=True, index=True, nullable=False)
    role = Column(Enum(RoleEnum), nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    deleted_at = Column(DateTime, nullable=True)
