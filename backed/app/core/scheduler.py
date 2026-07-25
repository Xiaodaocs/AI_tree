"""APScheduler 定时调度（进程内，替代 Celery beat）。

每周五 00:00 触发 WeeklyDigestService.run()（爬虫 + AI 总结 + patch .aitree.json）。
触发时间由 settings.weekly_cron_* 控制，默认周五 0 点。
"""
from __future__ import annotations

from typing import Optional

import structlog
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger

from app.config import settings

logger = structlog.get_logger()

_scheduler: Optional[AsyncIOScheduler] = None


async def run_weekly_digest() -> None:
    """定时任务入口：跑周更 AI 总结全流程。"""
    from app.services.weekly_digest_service import WeeklyDigestService

    try:
        logger.info("scheduler.weekly_digest.start")
        service = WeeklyDigestService()
        result = await service.run()
        logger.info("scheduler.weekly_digest.done", result=result)
    except Exception:
        logger.exception("scheduler.weekly_digest.failed")


def start_scheduler() -> Optional[AsyncIOScheduler]:
    global _scheduler
    if _scheduler is not None:
        return _scheduler
    if not settings.weekly_digest_enabled:
        logger.info("scheduler.disabled", reason="weekly_digest_enabled=false")
        return None

    _scheduler = AsyncIOScheduler(timezone="UTC")
    _scheduler.add_job(
        run_weekly_digest,
        CronTrigger(
            day_of_week=settings.weekly_cron_day_of_week,
            hour=settings.weekly_cron_hour,
            minute=settings.weekly_cron_minute,
            timezone="UTC",
        ),
        id="weekly_digest",
        replace_existing=True,
        coalesce=True,
        misfire_grace_time=3600,  # 错过 1 小时内仍补跑
    )
    _scheduler.start()
    logger.info(
        "scheduler.started",
        day_of_week=settings.weekly_cron_day_of_week,
        hour=settings.weekly_cron_hour,
        minute=settings.weekly_cron_minute,
    )
    return _scheduler


def shutdown_scheduler() -> None:
    global _scheduler
    if _scheduler is not None:
        try:
            _scheduler.shutdown(wait=False)
        except Exception:
            logger.debug("scheduler.shutdown_error")
        _scheduler = None
