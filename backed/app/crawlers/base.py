from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from datetime import date
from typing import Any, Optional

import structlog

logger = structlog.get_logger()


@dataclass
class CrawlResult:
    source: str
    title: str
    summary: Optional[str] = None
    full_content: Optional[str] = None
    date: Optional[date] = None
    url: Optional[str] = None
    image_url: Optional[str] = None
    source_id: Optional[str] = None
    tags: list[str] = field(default_factory=list)
    metadata: dict[str, Any] = field(default_factory=dict)

    def to_dict(self) -> dict[str, Any]:
        return {
            "source": self.source,
            "title": self.title,
            "summary": self.summary,
            "full_content": self.full_content,
            "date": self.date or date.today(),
            "url": self.url,
            "image_url": self.image_url,
            "source_id": self.source_id,
            "tags": self.tags,
            "metadata": self.metadata,
        }


class BaseCrawler(ABC):
    source: str
    name: str
    version: str = "1.0.0"

    @abstractmethod
    async def crawl(self, **kwargs: Any) -> list[CrawlResult]:
        ...

    @abstractmethod
    async def validate(self) -> bool:
        ...

    def __repr__(self) -> str:
        return f"{self.__class__.__name__}(source={self.source})"