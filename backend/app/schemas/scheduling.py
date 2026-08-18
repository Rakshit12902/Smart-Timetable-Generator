from pydantic import BaseModel, ConfigDict
from typing import Optional
from uuid import UUID
from datetime import datetime

class CourseAllocationBase(BaseModel):
    institution_id: Optional[UUID] = None
    semester_id: UUID
    faculty_id: UUID
    subject_id: UUID
    section_id: UUID

class CourseAllocationCreate(CourseAllocationBase):
    pass

class CourseAllocationResponse(CourseAllocationBase):
    id: UUID
    institution_id: Optional[UUID] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    
    model_config = ConfigDict(from_attributes=True)

from typing import List

class CourseAllocationBulkCreate(BaseModel):
    institution_id: Optional[UUID] = None
    faculty_id: UUID
    subject_ids: List[UUID]
    section_ids: List[UUID]
