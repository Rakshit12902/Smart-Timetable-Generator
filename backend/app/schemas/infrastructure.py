from pydantic import BaseModel, ConfigDict
from typing import Optional, List
from uuid import UUID
from datetime import datetime

class RoomBase(BaseModel):
    room_number: str
    capacity: int
    type: str
    has_projector: bool = False
    has_smart_board: bool = False
    institution_id: Optional[UUID] = None
    building_id: Optional[UUID] = None
    department_id: Optional[UUID] = None

class RoomCreate(RoomBase):
    pass

class RoomResponse(RoomBase):
    id: UUID
    institution_id: Optional[UUID] = None
    building_id: Optional[UUID] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    model_config = ConfigDict(from_attributes=True)

class SubjectBase(BaseModel):
    code: str
    name: str
    semester: int = 1
    type: str = "Theory"
    credits: int
    lecture_hours: int = 0
    tutorial_hours: int = 0
    practical_hours: int = 0
    institution_id: Optional[UUID] = None
    department_id: Optional[UUID] = None
    program_id: Optional[UUID] = None

class SubjectCreate(SubjectBase):
    pass

class SubjectResponse(SubjectBase):
    id: UUID
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    model_config = ConfigDict(from_attributes=True)
