import asyncio
from datetime import datetime, timezone
import structlog

logger = structlog.get_logger()


async def backup():
    logger.info("Database backup started", timestamp=datetime.now(timezone.utc).isoformat())


if __name__ == "__main__":
    asyncio.run(backup())