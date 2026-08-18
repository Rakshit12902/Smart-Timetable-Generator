from sqlalchemy import Column, String, ForeignKey, DateTime, Text
from sqlalchemy import Uuid as UUID
import uuid
from datetime import datetime
from app.database import Base

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    institution_id = Column(UUID(as_uuid=True), ForeignKey("institutions.id"), nullable=True)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    user_name = Column(String, nullable=False)
    user_role = Column(String, nullable=False)
    department_name = Column(String, nullable=True)
    action = Column(String, nullable=False)
    target_entity = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
