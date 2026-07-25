import asyncio
from typing import Any, Optional

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db
from app.core.auth import require_admin
from app.schemas.api import ApiResponse
from app.schemas.crawl import CrawlTriggerRequest
from app.services.crawl_service import CrawlService

router = APIRouter()


class DigestTriggerRequest(BaseModel):
    max_new_nodes: Optional[int] = None
    sources: Optional[list[str]] = None
    crawl_type: str = "manual"


@router.post("/trigger-crawl", response_model=ApiResponse)
async def trigger_crawl(
    request: CrawlTriggerRequest,
    db: AsyncSession = Depends(get_db),
    _user: dict[str, Any] = Depends(require_admin),
):
    service = CrawlService(db)
    result = await service.trigger_crawl(
        crawl_type=request.crawl_type,
        data_sources=request.data_sources,
    )
    return ApiResponse(success=True, data=result)


@router.post("/trigger-digest", response_model=ApiResponse)
async def trigger_digest(
    request: DigestTriggerRequest,
    _user: dict[str, Any] = Depends(require_admin),
):
    """触发完整周更流程（爬虫 + AI 总结 + ≤10 新节点 + patch .aitree.json）。
    后台执行，立即返回；结果见 crawl_logs / tree_state / /admin/monitor。"""
    from app.services.weekly_digest_service import WeeklyDigestService

    async def _bg():
        try:
            service = WeeklyDigestService()
            await service.run(
                max_new_nodes=request.max_new_nodes,
                crawl_type=request.crawl_type,
                sources=request.sources,
            )
        except Exception:
            import structlog
            structlog.get_logger().exception("admin.trigger_digest.failed")

    asyncio.create_task(_bg())
    return ApiResponse(
        success=True,
        data={"status": "running", "message": "Weekly digest triggered in background"},
    )


@router.post("/recalculate-layout", response_model=ApiResponse)
async def recalculate_layout(
    db: AsyncSession = Depends(get_db),
    _user: dict[str, Any] = Depends(require_admin),
):
    from app.services.tree_service import TreeService
    service = TreeService(db)
    await service.recalculate_layout()
    return ApiResponse(success=True, data={"message": "Layout recalculation triggered"})


@router.get("/crawl-logs", response_model=ApiResponse)
async def list_crawl_logs(
    page: int = 1,
    page_size: int = 20,
    db: AsyncSession = Depends(get_db),
    _user: dict[str, Any] = Depends(require_admin),
):
    service = CrawlService(db)
    result = await service.list_crawl_logs(page=page, page_size=page_size)
    return ApiResponse(success=True, data=result)