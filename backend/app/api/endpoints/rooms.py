from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from typing import List
from uuid import UUID

from app.database import get_db
from app.models.user import User
from app.api.deps import get_current_active_user
from app.models.infrastructure import Room
from app.schemas.infrastructure import RoomCreate, RoomResponse

router = APIRouter()

@router.get("/", response_model=List[RoomResponse])
async def read_rooms(skip: int = 0, limit: int = 100, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    query = select(Room).where(Room.institution_id == current_user.institution_id).where(Room.deleted_at == None)
    role_val = str(getattr(current_user.role, 'value', current_user.role))
    if role_val in ["ADMIN", "DEPT_ADMIN"] and current_user.department_id:
        query = query.where(Room.department_id == current_user.department_id)
        
    result = await db.execute(query.offset(skip).limit(limit))
    rooms = result.scalars().all()
    return rooms

@router.post("/", response_model=RoomResponse)
async def create_room(room: RoomCreate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    data = room.model_dump(exclude_unset=True)
    data["institution_id"] = current_user.institution_id
    if not data.get("department_id") and current_user.department_id:
        data["department_id"] = current_user.department_id
        
    if not data.get("building_id"):
        from app.models.infrastructure import Building
        b_res = await db.execute(select(Building).where(Building.institution_id == current_user.institution_id))
        b = b_res.scalars().first()
        if b:
            data["building_id"] = b.id
        else:
            r_res = await db.execute(select(Room).where(Room.institution_id == current_user.institution_id))
            r_sample = r_res.scalars().first()
            if r_sample and r_sample.building_id:
                data["building_id"] = r_sample.building_id
            else:
                import uuid
                data["building_id"] = uuid.UUID("22222222-2222-2222-2222-222222222222")

    db_room = Room(**data)
    db.add(db_room)
    await db.commit()
    await db.refresh(db_room)
    return db_room

@router.delete("/{room_id}")
async def delete_room(room_id: UUID, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    result = await db.execute(select(Room).where(Room.institution_id == current_user.institution_id).where(Room.id == room_id))
    db_room = result.scalars().first()
    if not db_room:
        raise HTTPException(status_code=404, detail="Room not found")
    await db.delete(db_room)
    await db.commit()
    return {"message": "Room deleted successfully"}

@router.put("/{room_id}", response_model=RoomResponse)
async def update_room(room_id: UUID, room: RoomCreate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    result = await db.execute(select(Room).where(Room.institution_id == current_user.institution_id).where(Room.id == room_id))
    db_room = result.scalars().first()
    if not db_room:
        raise HTTPException(status_code=404, detail="Room not found")
    
    for key, value in room.model_dump(exclude_unset=True).items():
        if value is not None:
            setattr(db_room, key, value)
        
    if not db_room.department_id and current_user.department_id:
        db_room.department_id = current_user.department_id
    
    await db.commit()
    await db.refresh(db_room)
    return db_room
