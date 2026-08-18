import uuid
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from typing import List, Dict, Any
from app.database import get_db
from app.models.user import User
from app.api.deps import get_current_active_user
from app.models.notification import Notification
from pydantic import BaseModel

router = APIRouter()

class NotificationResponse(BaseModel):
    id: str
    title: str
    message: str
    is_read: bool
    created_at: str

@router.get("/")
@router.get("/{recipient_id}")
async def get_notifications(recipient_id: str = "All", db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    result = await db.execute(
        select(Notification)
        .where((Notification.recipient_id == recipient_id) | (Notification.recipient_id == "All"))
        .order_by(Notification.created_at.desc())
        .limit(20)
    )
    notifications = result.scalars().all()
    
    return [
        {
            "id": str(n.id),
            "title": n.title,
            "message": n.message,
            "is_read": n.is_read,
            "created_at": n.created_at.isoformat() + "Z" if n.created_at else ""
        } for n in notifications
    ]

@router.post("/{notification_id}/read")
async def mark_as_read(notification_id: str, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    result = await db.execute(select(Notification).where(Notification.id == uuid.UUID(notification_id)))
    notification = result.scalars().first()
    if notification:
        notification.is_read = True
        await db.commit()
    return {"status": "success"}

@router.post("/read-all")
async def mark_all_as_read(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    from sqlalchemy import update
    await db.execute(update(Notification).values(is_read=True))
    await db.commit()
    return {"status": "success", "message": "All notifications marked as read"}

@router.delete("/{notification_id}")
async def delete_notification(notification_id: str, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    result = await db.execute(select(Notification).where(Notification.id == uuid.UUID(notification_id)))
    notification = result.scalars().first()
    if notification:
        await db.delete(notification)
        await db.commit()
    return {"status": "success", "message": "Notification deleted"}

@router.delete("/")
@router.delete("/clear/{recipient_id}")
async def clear_all_notifications(recipient_id: str = "All", db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    from sqlalchemy import delete
    if recipient_id and recipient_id != "All":
        await db.execute(delete(Notification).where((Notification.recipient_id == recipient_id) | (Notification.recipient_id == "All")))
    else:
        await db.execute(delete(Notification))
    await db.commit()
    return {"status": "success", "message": "All notifications cleared"}
