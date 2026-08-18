from pydantic import BaseModel, ConfigDict
from typing import Optional
from uuid import UUID
from datetime import date, datetime

class SemesterBase(BaseModel):
    institution_id: Optional[UUID] = None
    program_id: UUID
    semester_number: int
    type: Optional[str] = "Odd"
    start_date: Optional[date] = None
    end_date: Optional[date] = None

class SemesterCreate(SemesterBase):
    pass

class SemesterResponse(SemesterBase):
    id: UUID
    institution_id: Optional[UUID] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    
    model_config = ConfigDict(from_attributes=True)

class SectionBase(BaseModel):
    institution_id: Optional[UUID] = None
    semester_id: UUID
    name: str
    student_strength: int = 60
    home_room_id: Optional[UUID] = None
    home_lab_room_id: Optional[UUID] = None

class SectionCreate(SectionBase):
    pass

class SectionResponse(SectionBase):
    id: UUID
    institution_id: Optional[UUID] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    
    model_config = ConfigDict(from_attributes=True)
