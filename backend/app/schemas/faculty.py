from pydantic import BaseModel, ConfigDict
from typing import Optional, List
from uuid import UUID
from datetime import datetime

class FacultyBase(BaseModel):
    employee_code: str
    first_name: str
    last_name: str
    email: Optional[str] = None
    designation: Optional[str] = None
    specialization: Optional[str] = None
    min_weekly_hours: int = 0
    max_weekly_hours: int = 40
    institution_id: Optional[UUID] = None
    department_id: Optional[UUID] = None
    user_id: Optional[UUID] = None
    subject_ids: List[UUID] = []

class FacultyCreate(FacultyBase):
    pass

class FacultyResponse(FacultyBase):
    id: UUID
    institution_id: Optional[UUID] = None
    department_id: Optional[UUID] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    model_config = ConfigDict(from_attributes=True)
