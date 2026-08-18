from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.sessions import SessionMiddleware
import uuid
from app.database import get_db, async_session
from app.models.core import Institution
from app.models.infrastructure import Building
from sqlalchemy.future import select

app = FastAPI(
    title="Smart College Timetable Generator API",
    version="0.1.0",
    description="Enterprise API for automatic college timetable generation."
)

@app.on_event("startup")
async def startup_event():
    async with async_session() as db:
        default_id = uuid.UUID('11111111-1111-1111-1111-111111111111')
        result = await db.execute(select(Institution).where(Institution.id == default_id))
        institution = result.scalars().first()
        if not institution:
            institution = Institution(id=default_id, name="Default University", code="DEF-UNI")
            db.add(institution)
            
        default_b_id = uuid.UUID('22222222-2222-2222-2222-222222222222')
        b_result = await db.execute(select(Building).where(Building.id == default_b_id))
        building = b_result.scalars().first()
        if not building:
            building = Building(id=default_b_id, institution_id=default_id, name="Main Campus")
            db.add(building)
            
        await db.commit()

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173", "http://localhost:5174", "http://localhost:5175", "http://localhost:5176",
        "http://127.0.0.1:5173", "http://127.0.0.1:5174", "http://127.0.0.1:5175", "http://127.0.0.1:5176"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

import os
app.add_middleware(SessionMiddleware, secret_key=os.environ.get("SESSION_SECRET_KEY", "super-secret-oauth-key-replace-in-prod"))

from app.api.router import api_router

@app.get("/health")
async def health_check():
    return {"status": "ok", "version": "0.1.0"}

app.include_router(api_router, prefix="/api/v1")
