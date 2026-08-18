from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from typing import Any

from app.database import get_db
from app.models.user import User
from app.api.deps import get_current_active_user
from app.models.faculty_preferences import FacultyPreference
from pydantic import BaseModel, Field

router = APIRouter()

class FacultyPreferenceUpdate(BaseModel):
    preferred_slots: list[dict[str, str]] = Field(default_factory=list)
    unpreferred_slots: list[dict[str, str]] = Field(default_factory=list)
    max_daily_hours: int = Field(default=4, ge=1, le=6)
    max_consecutive_hours: int = Field(default=2, ge=1, le=4)

@router.get("/{faculty_id}")
async def get_faculty_preference(faculty_id: str, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)) -> Any:
    """
    Get preferences for a specific faculty member.
    """
    result = await db.execute(select(FacultyPreference).where(FacultyPreference.institution_id == str(current_user.institution_id)).filter(FacultyPreference.faculty_id == faculty_id))
    pref = result.scalars().first()
    
    if not pref:
        return {
            "faculty_id": faculty_id,
            "preferred_slots": [],
            "unpreferred_slots": [],
            "max_daily_hours": 4,
            "max_consecutive_hours": 2
        }
    
    return pref

@router.put("/{faculty_id}")
async def update_faculty_preference(
    faculty_id: str,
    pref_in: FacultyPreferenceUpdate,
    db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)
) -> Any:
    """
    Update or create preferences for a specific faculty member.
    """
    result = await db.execute(select(FacultyPreference).where(FacultyPreference.institution_id == str(current_user.institution_id)).filter(FacultyPreference.faculty_id == faculty_id))
    pref = result.scalars().first()
    
    if pref:
        pref.preferred_slots = pref_in.preferred_slots
        pref.unpreferred_slots = pref_in.unpreferred_slots
        pref.max_daily_hours = pref_in.max_daily_hours
        pref.max_consecutive_hours = pref_in.max_consecutive_hours
        pref.institution_id = str(current_user.institution_id)
    else:
        pref = FacultyPreference(
            institution_id=str(current_user.institution_id),
            faculty_id=faculty_id,
            preferred_slots=pref_in.preferred_slots,
            unpreferred_slots=pref_in.unpreferred_slots,
            max_daily_hours=pref_in.max_daily_hours,
            max_consecutive_hours=pref_in.max_consecutive_hours
        )
        db.add(pref)
        
    await db.commit()
    await db.refresh(pref)
    return pref
