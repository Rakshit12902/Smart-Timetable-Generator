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
    institution_id: UUID
    building_id: UUID
    department_id: Optional[UUID] = None

class RoomCreate(RoomBase):
    pass

class RoomResponse(RoomBase):
    id: UUID
    created_at: datetime
    updated_at: datetime
    model_config = ConfigDict(from_attributes=True)

class SubjectBase(BaseModel):
    code: str
    name: str
    semester: int = 1
    type: str = "Theory"
    credits: int
    weekly_theory_hours: int = 0
    weekly_lab_hours: int = 0
    institution_id: UUID
    department_id: UUID

class SubjectCreate(SubjectBase):
    pass

class SubjectResponse(SubjectBase):
    id: UUID
    created_at: datetime
    updated_at: datetime
    model_config = ConfigDict(from_attributes=True)
