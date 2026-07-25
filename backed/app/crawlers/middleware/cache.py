from datetime import datetime, timedelta
from typing import Any, Optional

import structlog

logger = structlog.get_logger()


class ResponseCache:
    def __init__(self):
        self._cache: dict[str, tuple[Any, datetime]] = {}
        self._ttl: timedelta = timedelta(hours=1)

    def get(self, key: str) -> Optional[Any]:
        if key in self._cache:
            value, timestamp = self._cache[key]
            if datetime.now() - timestamp < self._ttl:
                return value
            del self._cache[key]
        return None

    def set(self, key: str, value: Any) -> None:
        self._cache[key] = (value, datetime.now())

    def clear(self) -> None:
        self._cache.clear()

    def clean_expired(self) -> None:
        now = datetime.now()
        expired = [k for k, (_, ts) in self._cache.items() if now - ts >= self._ttl]
        for k in expired:
            del self._cache[k]