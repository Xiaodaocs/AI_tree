import structlog

logger = structlog.get_logger()


async def run_cleanup_old_crawl_logs() -> dict:
    logger.info("Running maintenance: cleanup old crawl logs")
    return {"status": "completed", "deleted": 0}


async def run_vacuum_analyze() -> dict:
    logger.info("Running maintenance: VACUUM ANALYZE")
    return {"status": "completed"}