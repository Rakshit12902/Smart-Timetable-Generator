from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from typing import List
from uuid import UUID

from app.database import get_db
from app.models.user import User
from app.api.deps import get_current_active_user
from app.models.core import Program
from app.schemas.core import ProgramCreate, ProgramResponse

router = APIRouter()

@router.get("/", response_model=List[ProgramResponse])
async def read_programs(skip: int = 0, limit: int = 100, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    result = await db.execute(select(Program).where(Program.institution_id == current_user.institution_id).where(Program.deleted_at == None).offset(skip).limit(limit))
    programs = result.scalars().all()
    return programs

@router.post("/", response_model=ProgramResponse)
async def create_program(program: ProgramCreate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    db_program = Program(**program.model_dump(), institution_id=current_user.institution_id)
    db.add(db_program)
    await db.commit()
    await db.refresh(db_program)
    return db_program

@router.delete("/{program_id}")
async def delete_program(program_id: UUID, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    result = await db.execute(select(Program).where(Program.institution_id == current_user.institution_id).where(Program.id == program_id))
    db_program = result.scalars().first()
    if not db_program:
        raise HTTPException(status_code=404, detail="Program not found")
    await db.delete(db_program)
    await db.commit()
    return {"message": "Program deleted successfully"}

@router.put("/{program_id}", response_model=ProgramResponse)
async def update_program(program_id: UUID, program: ProgramCreate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    result = await db.execute(select(Program).where(Program.institution_id == current_user.institution_id).where(Program.id == program_id))
    db_program = result.scalars().first()
    if not db_program:
        raise HTTPException(status_code=404, detail="Program not found")
    
    for key, value in program.model_dump().items():
        setattr(db_program, key, value)
    
    await db.commit()
    await db.refresh(db_program)
    return db_program
