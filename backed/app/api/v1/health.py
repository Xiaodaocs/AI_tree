from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from redis.asyncio import Redis
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db, get_redis
from app.models.crawl_log import CrawlLog

router = APIRouter()


@router.get("")
async def health_check(
    db: AsyncSession = Depends(get_db),
    redis: Redis = Depends(get_redis),
):
    checks = {}

    try:
        await db.execute(text("SELECT 1"))
        checks["database"] = "healthy"
    except Exception as e:
        checks["database"] = f"unhealthy: {str(e)}"

    try:
        await redis.ping()
        checks["redis"] = "healthy"
    except Exception as e:
        checks["redis"] = f"unhealthy: {str(e)}"

    try:
        result = await db.execute(
            select(CrawlLog).order_by(CrawlLog.started_at.desc()).limit(1)
        )
        last_crawl = result.scalar_one_or_none()
        checks["last_crawl"] = {
            "date": last_crawl.started_at.isoformat() if last_crawl else None,
            "status": last_crawl.status if last_crawl else None,
        }
    except Exception:
        checks["last_crawl"] = {"date": None, "status": "unavailable"}

    overall = "healthy" if all(
        v == "healthy" or (isinstance(v, dict) and v.get("status") != "unavailable")
        for v in checks.values()
    ) else "degraded"

    return {
        "status": overall,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "checks": checks,
    }