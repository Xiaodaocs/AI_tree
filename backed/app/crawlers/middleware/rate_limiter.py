import asyncio
import time
from collections import defaultdict
from datetime import datetime

import structlog

logger = structlog.get_logger()


class RateLimiter:
    def __init__(self, max_requests: int = 10, window_seconds: float = 1.0):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._requests: defaultdict[str, list[float]] = defaultdict(list)

    async def acquire(self, key: str = "default") -> None:
        now = time.monotonic()
        self._requests[key] = [t for t in self._requests[key] if now - t < self.window_seconds]

        if len(self._requests[key]) >= self.max_requests:
            oldest = self._requests[key][0]
            wait_time = self.window_seconds - (now - oldest)
            if wait_time > 0:
                await asyncio.sleep(wait_time)

        self._requests[key].append(time.monotonic())