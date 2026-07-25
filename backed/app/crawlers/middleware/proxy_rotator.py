import random
from typing import Optional

import structlog

logger = structlog.get_logger()


class ProxyRotator:
    def __init__(self, proxies: list[str] | None = None):
        self._proxies = proxies or []
        self._index = 0

    def add_proxy(self, proxy: str) -> None:
        self._proxies.append(proxy)

    def get_next(self) -> Optional[str]:
        if not self._proxies:
            return None
        proxy = self._proxies[self._index]
        self._index = (self._index + 1) % len(self._proxies)
        return proxy

    def get_random(self) -> Optional[str]:
        if not self._proxies:
            return None
        return random.choice(self._proxies)