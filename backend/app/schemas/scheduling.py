from pydantic import BaseModel, ConfigDict
from typing import Optional
from uuid import UUID
from datetime import datetime

class CourseAllocationBase(BaseModel):
    institution_id: UUID
    semester_id: UUID
    faculty_id: UUID
    subject_id: UUID
    section_id: UUID

class CourseAllocationCreate(CourseAllocationBase):
    pass

class CourseAllocationResponse(CourseAllocationBase):
    id: UUID
    created_at: datetime
    updated_at: datetime
    
    model_config = ConfigDict(from_attributes=True)

from typing import List

class CourseAllocationBulkCreate(BaseModel):
    institution_id: UUID
    faculty_id: UUID
    subject_ids: List[UUID]
    section_ids: List[UUID]
