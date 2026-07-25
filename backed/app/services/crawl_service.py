import asyncio
from typing import Any, Optional

from sqlalchemy import and_, desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.crawl_log import CrawlLog
from app.database import async_session_factory

import structlog

logger = structlog.get_logger()


class CrawlService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def trigger_crawl(
        self,
        crawl_type: str = "manual",
        data_sources: Optional[list[str]] = None,
    ) -> dict[str, Any]:
        log = CrawlLog(
            crawl_type=crawl_type,
            status="running",
            source_stats={"requested_sources": data_sources or ["all"]},
        )
        self.db.add(log)
        await self.db.commit()
        await self.db.refresh(log)

        asyncio.create_task(self._run_crawl_background(str(log.id), crawl_type, data_sources))

        return {
            "crawl_id": str(log.id),
            "status": "running",
            "message": f"Crawl triggered ({crawl_type})",
        }

    async def _run_crawl_background(
        self,
        log_id: str,
        crawl_type: str,
        data_sources: Optional[list[str]],
    ) -> None:
        from app.crawlers.engine import CrawlEngine

        try:
            engine = CrawlEngine(async_session_factory)
            result = await engine.run(
                sources=data_sources,
                max_results=50,
                crawl_type=crawl_type,
            )
            logger.info("Background crawl completed", log_id=log_id, result=result)
        except Exception as e:
            logger.error("Background crawl failed", log_id=log_id, error=str(e))
            async with async_session_factory() as db:
                result = await db.execute(select(CrawlLog).where(CrawlLog.id == log_id))
                log = result.scalar_one_or_none()
                if log:
                    log.status = "failed"
                    log.error_log = [{"phase": "background", "error": str(e)}]
                    await db.commit()

    async def list_crawl_logs(
        self,
        page: int = 1,
        page_size: int = 20,
    ) -> dict[str, Any]:
        total = await self.db.scalar(select(func.count(CrawlLog.id)))

        query = (
            select(CrawlLog)
            .order_by(desc(CrawlLog.started_at))
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        result = await self.db.execute(query)
        items = result.scalars().all()

        return {
            "items": items,
            "total": total or 0,
            "page": page,
            "page_size": page_size,
        }