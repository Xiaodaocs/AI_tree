from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db
from app.schemas.api import ApiResponse, PaginatedResponse
from app.services.connection_service import ConnectionService

router = APIRouter()


@router.get("", response_model=PaginatedResponse)
async def list_connections(
    relation_type: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
):
    service = ConnectionService(db)
    result = await service.list_connections(
        relation_type=relation_type,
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
        },
    )


@router.get("/{event_id}", response_model=ApiResponse)
async def get_event_connections(
    event_id: UUID = Path(...),
    db: AsyncSession = Depends(get_db),
):
    service = ConnectionService(db)
    connections = await service.get_by_event(event_id)
    return ApiResponse(success=True, data=connections)