from datetime import date
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db
from app.schemas.api import ApiResponse, PaginatedResponse
from app.schemas.event import EventDetailResponse
from app.services.event_service import EventService

router = APIRouter()


@router.get("", response_model=PaginatedResponse)
async def list_events(
    trunk: Optional[str] = Query(None, pattern="^(text|image|video|other)$"),
    category: Optional[str] = Query(None),
    min_importance: float = Query(1.0, ge=1.0, le=10.0),
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    sort_by: str = Query("date", pattern="^(date|importance|created_at)$"),
    sort_order: str = Query("desc", pattern="^(asc|desc)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
):
    service = EventService(db)
    result = await service.list_events(
        trunk=trunk,
        category=category,
        min_importance=min_importance,
        start_date=start_date,
        end_date=end_date,
        sort_by=sort_by,
        sort_order=sort_order,
        page=page,
        page_size=page_size,
    )
    return PaginatedResponse(
        success=True,
        data=result["items"],
        meta={
            "total": result["total"],
            "page": page,
            "page_size": page_size,
            "total_pages": (result["total"] + page_size - 1) // page_size,
        },
    )


@router.get("/search", response_model=PaginatedResponse)
async def search_events(
    q: str = Query(..., min_length=1),
    trunk: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    service = EventService(db)
    result = await service.search(q, trunk=trunk, page=page, page_size=page_size)
    return PaginatedResponse(
        success=True,
        data=result["items"],
        meta={"total": result["total"], "page": page, "page_size": page_size},
    )


@router.get("/{event_id}", response_model=ApiResponse[EventDetailResponse])
async def get_event(
    event_id: UUID = Path(...),
    db: AsyncSession = Depends(get_db),
):
    service = EventService(db)
    event = await service.get_by_id(event_id)
    if not event:
        return ApiResponse(success=False, error="Event not found")
    related = await service.get_related_events(event_id)
    return ApiResponse(
        success=True,
        data=EventDetailResponse(event=event, related_events=related),
    )