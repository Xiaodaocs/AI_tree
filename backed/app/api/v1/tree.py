from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, Query
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db
from app.schemas.api import ApiResponse
from app.schemas.tree import (
    AitreeTreeResponse,
    TreeResponse,
    BranchCreationLogSchema,
    NewBranchesResponse,
)
from app.services.aitree_service import AitreeService
from app.services.tree_service import TreeService

router = APIRouter()


@router.get("", response_model=ApiResponse[AitreeTreeResponse])
async def get_tree(
    trunk: Optional[str] = Query(None, pattern="^(text|image|video|other)$"),
    min_importance: float = Query(1.0, ge=1.0, le=10.0),
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    limit: int = Query(500, le=1000),
    include_connections: bool = Query(True),
    db: AsyncSession = Depends(get_db),
):
    """3D 生命树主数据。从 canonical .aitree.json（tree_state 最新行）投影，
    返回 {nodes, connections, trunks, generated_at}。前端据 trunks 做动态布局。"""
    service = AitreeService(db)
    tree_data = await service.get_aitree(
        trunk_filter=trunk,
        min_importance=min_importance,
        date_range=(start_date, end_date),
        limit=limit,
    )
    return ApiResponse(
        success=True,
        data=tree_data,
        meta={
            "total_nodes": len(tree_data.nodes),
            "total_connections": len(tree_data.connections),
            "total_trunks": len(tree_data.trunks),
            "last_updated": tree_data.generated_at.isoformat() if tree_data.generated_at else None,
        },
    )


@router.get("/aitree.json")
async def get_aitree_file(db: AsyncSession = Depends(get_db)):
    """下载完整 .aitree.json 文件（{kind, version, exported_at, generated_at, trunks, nodes, connections}）。
    可直接导入前端或作为备份。"""
    service = AitreeService(db)
    blob = await service.export_aitree_file()
    resp = JSONResponse(content=blob)
    resp.headers["Content-Disposition"] = 'attachment; filename="ai-evolution-tree.aitree.json"'
    return resp


@router.get("/branches/new", response_model=ApiResponse[NewBranchesResponse])
async def get_new_branches(
    unread_only: bool = Query(True),
    db: AsyncSession = Depends(get_db),
):
    service = TreeService(db)
    result = await service.get_new_branches(unread_only=unread_only)
    return ApiResponse(success=True, data=result)


@router.post("/branches/{log_id}/read", response_model=ApiResponse[BranchCreationLogSchema])
async def mark_branch_read(
    log_id: str,
    db: AsyncSession = Depends(get_db),
):
    from uuid import UUID

    service = TreeService(db)
    log = await service.mark_branch_as_read(UUID(log_id))
    if not log:
        return ApiResponse(success=False, error="Log not found")
    return ApiResponse(success=True, data=log)


@router.post("/branches/read-all", response_model=ApiResponse)
async def mark_all_branches_read(
    db: AsyncSession = Depends(get_db),
):
    service = TreeService(db)
    await service.mark_all_branches_read()
    return ApiResponse(success=True, data={"message": "All branches marked as read"})


@router.get("/stats", response_model=ApiResponse)
async def get_tree_stats(db: AsyncSession = Depends(get_db)):
    service = TreeService(db)
    stats = await service.get_stats()
    return ApiResponse(success=True, data=stats)


@router.get("/{snapshot_date}", response_model=ApiResponse[TreeResponse])
async def get_tree_snapshot(
    snapshot_date: date,
    db: AsyncSession = Depends(get_db),
):
    service = TreeService(db)
    snapshot = await service.get_snapshot(snapshot_date)
    if not snapshot:
        return ApiResponse(success=False, error="Snapshot not found")
    return ApiResponse(success=True, data=snapshot)