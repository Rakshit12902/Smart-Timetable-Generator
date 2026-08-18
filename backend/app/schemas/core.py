from pydantic import BaseModel, ConfigDict
from typing import Optional, List
from uuid import UUID
from datetime import datetime

class DepartmentBase(BaseModel):
    name: str
    code: str
    hod: Optional[str] = None
    settings: Optional[dict] = None
    institution_id: Optional[UUID] = None

class DepartmentCreate(DepartmentBase):
    hod_name: Optional[str] = None

class DepartmentResponse(DepartmentBase):
    id: UUID
    hod_name: Optional[str] = None
    institution_id: Optional[UUID] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)

class ProgramBase(BaseModel):
    name: str
    code: Optional[str] = None
    department_id: Optional[UUID] = None
    duration_years: int = 4
    total_semesters: int = 8
    institution_id: Optional[UUID] = None

class ProgramCreate(ProgramBase):
    pass

class ProgramResponse(ProgramBase):
    id: UUID
    institution_id: Optional[UUID] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)
