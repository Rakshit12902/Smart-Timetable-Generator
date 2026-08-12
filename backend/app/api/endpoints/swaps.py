from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import or_, and_
import uuid
from typing import List, Optional
from pydantic import BaseModel

from app.database import get_db
from app.models.user import User
from app.api.deps import get_current_active_user
from app.models.timetable import TimetableEntry, SwapRequest
from app.models.scheduling import CourseAllocation
from app.models.faculty import Faculty
from app.models.core import Section
from app.models.infrastructure import Subject, Room
from app.scheduler.validation import validate_move

router = APIRouter()

class SwapCreateRequest(BaseModel):
    requester_faculty_id: str
    target_faculty_id: str
    source_entry_id: str
    target_entry_id: str

@router.post("/request")
async def create_swap_request(req: SwapCreateRequest, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    # 1. Fetch entries
    source_query = await db.execute(select(TimetableEntry).where(TimetableEntry.institution_id == current_user.institution_id).where(TimetableEntry.id == uuid.UUID(req.source_entry_id)))
    source_entry = source_query.scalars().first()
    
    target_query = await db.execute(select(TimetableEntry).where(TimetableEntry.institution_id == current_user.institution_id).where(TimetableEntry.id == uuid.UUID(req.target_entry_id)))
    target_entry = target_query.scalars().first()
    
    if not source_entry or not target_entry:
        raise HTTPException(status_code=404, detail="Timetable entries not found")

    # 2. Validate Source -> Target Slot (KEEP ROOM)
    source_conflicts = await validate_move(
        db=db,
        entry_id=str(source_entry.id),
        new_room_id=str(source_entry.room_id),
        new_day=target_entry.day_of_week,
        new_start_time=target_entry.start_time.strftime("%H:%M"),
        ignore_entry_id=str(target_entry.id)
    )
    
    # 3. Validate Target -> Source Slot (KEEP ROOM)
    target_conflicts = await validate_move(
        db=db,
        entry_id=str(target_entry.id),
        new_room_id=str(target_entry.room_id),
        new_day=source_entry.day_of_week,
        new_start_time=source_entry.start_time.strftime("%H:%M"),
        ignore_entry_id=str(source_entry.id)
    )
    
    all_conflicts = source_conflicts + target_conflicts
    if all_conflicts:
        return {"valid": False, "conflicts": all_conflicts}
        
    # 4. Create Swap Request
    swap = SwapRequest(
        requester_faculty_id=uuid.UUID(req.requester_faculty_id),
        target_faculty_id=uuid.UUID(req.target_faculty_id),
        source_entry_id=source_entry.id,
        target_entry_id=target_entry.id,
        status="PENDING"
    )
    db.add(swap)
    await db.commit()
    
    return {"valid": True, "message": "Swap request submitted successfully"}

@router.get("/")
async def get_swap_requests(faculty_id: Optional[str] = None, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    query = select(SwapRequest).where(SwapRequest.institution_id == current_user.institution_id)
    if faculty_id:
        # Get requests sent BY this faculty or sent TO this faculty
        query = query.where(or_(
            SwapRequest.requester_faculty_id == uuid.UUID(faculty_id),
            SwapRequest.target_faculty_id == uuid.UUID(faculty_id)
        ))
    
    # Sort by pending first, then by date created
    query = query.order_by(SwapRequest.created_at.desc())
    result = await db.execute(query)
    requests = result.scalars().all()
    
    res_list = []
    for r in requests:
        # Fetch detailed info to display in UI
        # We need requester name, target name, and the times of the classes
        req_fac = await db.execute(select(Faculty).where(Faculty.institution_id == current_user.institution_id).where(Faculty.id == r.requester_faculty_id))
        target_fac = await db.execute(select(Faculty).where(Faculty.institution_id == current_user.institution_id).where(Faculty.id == r.target_faculty_id))
        
        src_entry = await db.execute(select(TimetableEntry).where(TimetableEntry.institution_id == current_user.institution_id).where(TimetableEntry.id == r.source_entry_id))
        tgt_entry = await db.execute(select(TimetableEntry).where(TimetableEntry.institution_id == current_user.institution_id).where(TimetableEntry.id == r.target_entry_id))
        
        req_fac_obj = req_fac.scalars().first()
        target_fac_obj = target_fac.scalars().first()
        src_entry_obj = src_entry.scalars().first()
        tgt_entry_obj = tgt_entry.scalars().first()
        
        src_subject_name = "Unknown"
        tgt_subject_name = "Unknown"
        
        if src_entry_obj:
            src_alloc = await db.execute(select(CourseAllocation).where(CourseAllocation.institution_id == current_user.institution_id).where(CourseAllocation.id == src_entry_obj.allocation_id))
            src_alloc_obj = src_alloc.scalars().first()
            if src_alloc_obj:
                src_sub = await db.execute(select(Subject).where(Subject.institution_id == current_user.institution_id).where(Subject.id == src_alloc_obj.subject_id))
                src_subject = src_sub.scalars().first()
                if src_subject: src_subject_name = src_subject.name
                
        if tgt_entry_obj:
            tgt_alloc = await db.execute(select(CourseAllocation).where(CourseAllocation.institution_id == current_user.institution_id).where(CourseAllocation.id == tgt_entry_obj.allocation_id))
            tgt_alloc_obj = tgt_alloc.scalars().first()
            if tgt_alloc_obj:
                tgt_sub = await db.execute(select(Subject).where(Subject.institution_id == current_user.institution_id).where(Subject.id == tgt_alloc_obj.subject_id))
                tgt_subject = tgt_sub.scalars().first()
                if tgt_subject: tgt_subject_name = tgt_subject.name
        
        res_list.append({
            "id": str(r.id),
            "requester_faculty_id": str(r.requester_faculty_id),
            "requester_name": f"{req_fac_obj.first_name} {req_fac_obj.last_name}" if req_fac_obj else "Unknown",
            "target_faculty_id": str(r.target_faculty_id),
            "target_name": f"{target_fac_obj.first_name} {target_fac_obj.last_name}" if target_fac_obj else "Unknown",
            "source_entry_id": str(r.source_entry_id),
            "source_subject": src_subject_name,
            "source_day": src_entry_obj.day_of_week if src_entry_obj else "?",
            "source_time": src_entry_obj.start_time.strftime("%H:%M") if src_entry_obj else "?",
            "target_entry_id": str(r.target_entry_id),
            "target_subject": tgt_subject_name,
            "target_day": tgt_entry_obj.day_of_week if tgt_entry_obj else "?",
            "target_time": tgt_entry_obj.start_time.strftime("%H:%M") if tgt_entry_obj else "?",
            "status": r.status,
            "created_at": r.created_at.isoformat() if r.created_at else None
        })
        
    return res_list

@router.put("/{swap_id}/approve")
async def approve_swap(swap_id: str, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    swap_query = await db.execute(select(SwapRequest).where(SwapRequest.institution_id == current_user.institution_id).where(SwapRequest.id == uuid.UUID(swap_id)))
    swap = swap_query.scalars().first()
    
    if not swap:
        raise HTTPException(status_code=404, detail="Swap request not found")
        
    if swap.status != "PENDING":
        raise HTTPException(status_code=400, detail="Only pending requests can be approved")
        
    # Get entries
    source_query = await db.execute(select(TimetableEntry).where(TimetableEntry.institution_id == current_user.institution_id).where(TimetableEntry.id == swap.source_entry_id))
    source_entry = source_query.scalars().first()
    
    target_query = await db.execute(select(TimetableEntry).where(TimetableEntry.institution_id == current_user.institution_id).where(TimetableEntry.id == swap.target_entry_id))
    target_entry = target_query.scalars().first()
    
    if not source_entry or not target_entry:
        raise HTTPException(status_code=400, detail="One or more classes no longer exist")
        
    # Validate one last time
    source_conflicts = await validate_move(
        db=db,
        entry_id=str(source_entry.id),
        new_room_id=str(source_entry.room_id),
        new_day=target_entry.day_of_week,
        new_start_time=target_entry.start_time.strftime("%H:%M"),
        ignore_entry_id=str(target_entry.id)
    )
    
    target_conflicts = await validate_move(
        db=db,
        entry_id=str(target_entry.id),
        new_room_id=str(target_entry.room_id),
        new_day=source_entry.day_of_week,
        new_start_time=source_entry.start_time.strftime("%H:%M"),
        ignore_entry_id=str(source_entry.id)
    )
    
    all_conflicts = source_conflicts + target_conflicts
    if all_conflicts:
        swap.status = "REJECTED"
        await db.commit()
        raise HTTPException(status_code=400, detail=f"Conflicts detected. Auto-rejected: {', '.join(all_conflicts)}")
        
    # Perform the swap (times only)!
    temp_day = source_entry.day_of_week
    temp_start = source_entry.start_time
    temp_end = source_entry.end_time
    
    source_entry.day_of_week = target_entry.day_of_week
    source_entry.start_time = target_entry.start_time
    source_entry.end_time = target_entry.end_time
    
    target_entry.day_of_week = temp_day
    target_entry.start_time = temp_start
    target_entry.end_time = temp_end
    
    swap.status = "APPROVED"
    await db.commit()
    
    return {"message": "Swap approved and executed"}

@router.put("/{swap_id}/reject")
async def reject_swap(swap_id: str, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    swap_query = await db.execute(select(SwapRequest).where(SwapRequest.institution_id == current_user.institution_id).where(SwapRequest.id == uuid.UUID(swap_id)))
    swap = swap_query.scalars().first()
    
    if not swap:
        raise HTTPException(status_code=404, detail="Swap request not found")
        
    swap.status = "REJECTED"
    await db.commit()
    
    return {"message": "Swap request rejected"}
