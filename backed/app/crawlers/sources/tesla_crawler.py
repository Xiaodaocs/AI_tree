from datetime import date, datetime
from typing import Any, Optional

import httpx
import structlog

from app.crawlers.base import BaseCrawler, CrawlResult
from app.config import settings

logger = structlog.get_logger()


class TeslaCrawler(BaseCrawler):
    source = "tesla"
    name = "Tesla AI Blog Crawler"

    async def crawl(self, **kwargs: Any) -> list[CrawlResult]:
        max_results = kwargs.get("max_results", 30)

        async with httpx.AsyncClient(timeout=settings.crawl_request_timeout) as client:
            return await self._fetch_blog(client, max_results)

    async def _fetch_blog(
        self, client: httpx.AsyncClient, max_results: int
    ) -> list[CrawlResult]:
        url = "https://www.tesla.com/cua-api/tesla/v1/blog"
        params = {"limit": min(max_results, 30), "offset": 0}

        try:
            response = await client.get(url, params=params)
            response.raise_for_status()
            data = response.json()
            items = data if isinstance(data, list) else data.get("data", [])

            results = []
            for item in items:
                pub_date = self._parse_date(item.get("date") or item.get("created_at"))
                results.append(CrawlResult(
                    source=self.source,
                    title=item.get("title", "Untitled"),
                    summary=(item.get("excerpt") or item.get("description") or "")[:2000],
                    date=pub_date or date.today(),
                    url=item.get("url") or f"https://www.tesla.com/blog/{item.get('slug', '')}",
                    source_id=str(item.get("id")) if item.get("id") else item.get("slug"),
                    tags=["tesla", "autonomous", "hardware"],
                    metadata={
                        "category": item.get("category", ""),
                        "image": item.get("image", ""),
                    },
                ))
            return results
        except Exception as e:
            logger.error("Tesla blog fetch error", error=str(e))
            return []

    @staticmethod
    def _parse_date(date_str: Optional[str]) -> Optional[date]:
        if not date_str:
            return None
        try:
            return datetime.strptime(date_str[:10], "%Y-%m-%d").date()
        except (ValueError, IndexError):
            return None

    async def validate(self) -> bool:
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                response = await client.get("https://www.tesla.com/cua-api/tesla/v1/blog?limit=1")
                return response.status_code == 200
        except Exception:
            return False