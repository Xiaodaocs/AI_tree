from datetime import datetime, timezone

from app.crawlers.scheduler import crawl_scheduler
from app.crawlers.pipeline import CrawlPipeline
from app.crawlers.base import CrawlResult

import structlog

logger = structlog.get_logger()


async def run_weekly_full_crawl() -> dict:
    logger.info("Starting weekly full crawl")
    results = await crawl_scheduler.run_weekly_crawl()

    total = sum(r.get("count", 0) for r in results.values())
    return {
        "status": "completed",
        "total": total,
        "sources": results,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


async def run_daily_incremental_crawl() -> dict:
    logger.info("Starting daily incremental crawl")
    since = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    results = await crawl_scheduler.run_daily_crawl(since=since)

    total = sum(r.get("count", 0) for r in results.values())
    return {
        "status": "completed",
        "total": total,
        "sources": results,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }