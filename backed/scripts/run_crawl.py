import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import structlog
from app.database import async_session_factory, engine
from app.models.base import BaseModel
from app.crawlers.engine import CrawlEngine

logger = structlog.get_logger()


async def init_db():
    async with engine.begin() as conn:
        await conn.run_sync(BaseModel.metadata.create_all)
    logger.info("Database tables created")


async def main():
    await init_db()

    engine_instance = CrawlEngine(async_session_factory)

    args = sys.argv[1:]
    max_results = 30
    sources: list[str] = []

    for arg in args:
        if arg.startswith("--max-results="):
            max_results = int(arg.split("=", 1)[1])
        elif arg == "--max-results":
            pass
        elif arg.isdigit():
            max_results = int(arg)
        else:
            sources.append(arg)

    sources = sources if sources else None
    if sources:
        logger.info("Running with specified sources", sources=sources, max_results=max_results)
    else:
        logger.info("Running with all sources", max_results=max_results)

    result = await engine_instance.run(
        sources=sources,
        max_results=max_results,
        crawl_type="manual",
    )

    print("\n" + "=" * 60)
    print("  CRAWL RESULTS")
    print("=" * 60)
    print(f"  Status:          {result['status']}")
    print(f"  Total crawled:   {result['total_crawled']}")
    print(f"  After dedup:     {result['after_dedup']}")
    print(f"  Analyzed:        {result['analyzed']}")
    print(f"  Saved to DB:     {result['saved']}")
    print(f"  Errors:          {result['errors']}")
    print(f"  Duration:        {result['duration_seconds']}s")
    print("-" * 60)
    print("  Source breakdown:")
    for name, stat in result["source_stats"].items():
        status_icon = "+" if stat["status"] == "success" else "x"
        error_msg = f" ({stat.get('error', '')})" if stat["status"] == "failed" else ""
        print(f"    [{status_icon}] {name}: {stat['count']} items{error_msg}")
    print("=" * 60)


if __name__ == "__main__":
    asyncio.run(main())