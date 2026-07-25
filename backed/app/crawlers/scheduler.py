from datetime import datetime, timedelta
from typing import Optional

from app.crawlers.base import BaseCrawler
from app.crawlers.registry import crawler_registry
from app.database import async_session_factory
from app.crawlers.engine import CrawlEngine

import structlog

logger = structlog.get_logger()


class CrawlScheduler:
    def __init__(self):
        self.registry = crawler_registry

    async def run_weekly_crawl(self) -> dict:
        try:
            engine = CrawlEngine(async_session_factory)
            result = await engine.run(
                sources=None,
                max_results=200,
                crawl_type="weekly",
            )
            logger.info("Weekly crawl completed", result=result)
            return result
        except Exception as e:
            logger.error("Weekly crawl failed", error=str(e))
            return {"status": "failed", "error": str(e)}

    async def run_daily_crawl(
        self, since: Optional[datetime] = None
    ) -> dict:
        if since is None:
            since = datetime.now() - timedelta(days=1)

        try:
            engine = CrawlEngine(async_session_factory)
            result = await engine.run(
                sources=None,
                max_results=50,
                crawl_type="daily",
            )
            logger.info("Daily crawl completed", result=result)
            return result
        except Exception as e:
            logger.error("Daily crawl failed", error=str(e))
            return {"status": "failed", "error": str(e)}


crawl_scheduler = CrawlScheduler()