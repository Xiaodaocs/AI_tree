from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db
from app.schemas.api import ApiResponse
from app.services.timeline_service import TimelineService

router = APIRouter()


@router.get("", response_model=ApiResponse)
async def get_timeline(
    trunk: Optional[str] = Query(None, pattern="^(text|image|video|other)$"),
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    db: AsyncSession = Depends(get_db),
):
    service = TimelineService(db)
    data = await service.get_timeline(
        trunk=trunk,
        start_date=start_date,
        end_date=end_date,
    )
    return ApiResponse(success=True, data=data)