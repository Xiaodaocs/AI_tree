import asyncio
from app.crawlers.registry import crawler_registry
import structlog

logger = structlog.get_logger()


async def check():
    sources = crawler_registry.list_sources()
    results = {}
    for source in sources:
        crawler = crawler_registry.get(source)
        if crawler:
            try:
                valid = await crawler.validate()
                results[source] = "OK" if valid else "FAILED"
            except Exception as e:
                results[source] = f"ERROR: {e}"
        else:
            results[source] = "NOT_FOUND"

    for source, status in results.items():
        logger.info("Crawler check", source=source, status=status)


if __name__ == "__main__":
    asyncio.run(check())