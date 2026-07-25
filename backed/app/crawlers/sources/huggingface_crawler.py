from datetime import date, datetime
from typing import Any, Optional

import httpx
import structlog

from app.crawlers.base import BaseCrawler, CrawlResult
from app.config import settings

logger = structlog.get_logger()


class HuggingFaceCrawler(BaseCrawler):
    source = "huggingface"
    name = "HuggingFace Blog Crawler"

    async def crawl(self, **kwargs: Any) -> list[CrawlResult]:
        max_results = kwargs.get("max_results", 30)

        async with httpx.AsyncClient(timeout=settings.crawl_request_timeout) as client:
            results = await self._fetch_blog(client, max_results)
            results += await self._fetch_models(client, max_results)
        return results

    async def _fetch_blog(
        self, client: httpx.AsyncClient, max_results: int
    ) -> list[CrawlResult]:
        url = "https://huggingface.co/api/blog"
        params = {"limit": min(max_results, 30)}

        try:
            response = await client.get(url, params=params)
            response.raise_for_status()
            items = response.json()

            results = []
            for item in items:
                pub_date = self._parse_date(item.get("date") or item.get("publishedAt"))
                results.append(CrawlResult(
                    source=self.source,
                    title=item.get("title", "Untitled"),
                    summary=item.get("subtitle", "")[:2000],
                    date=pub_date or date.today(),
                    url=f"https://huggingface.co/blog/{item.get('slug', '')}",
                    source_id=f"hf_blog_{item.get('id')}",
                    tags=["huggingface", "blog"],
                    metadata={
                        "author": item.get("author", ""),
                        "upvotes": item.get("upvotes", 0),
                    },
                ))
            return results
        except Exception as e:
            logger.error("HuggingFace blog fetch error", error=str(e))
            return []

    async def _fetch_models(
        self, client: httpx.AsyncClient, max_results: int
    ) -> list[CrawlResult]:
        url = "https://huggingface.co/api/models"
        params = {"sort": "downloads", "direction": "-1", "limit": min(max_results, 10)}

        try:
            response = await client.get(url, params=params)
            response.raise_for_status()
            items = response.json()

            results = []
            for item in items:
                results.append(CrawlResult(
                    source=self.source,
                    title=item.get("modelId", item.get("id", "Unknown")),
                    summary=item.get("pipeline_tag", "")[:2000],
                    date=date.today(),
                    url=f"https://huggingface.co/{item.get('modelId', item.get('id', ''))}",
                    source_id=item.get("id"),
                    tags=["huggingface", "model"],
                    metadata={
                        "downloads": item.get("downloads", 0),
                        "likes": item.get("likes", 0),
                        "pipeline_tag": item.get("pipeline_tag", ""),
                    },
                ))
            return results
        except Exception as e:
            logger.error("HuggingFace models fetch error", error=str(e))
            return []

    @staticmethod
    def _parse_date(date_str: Optional[str]) -> Optional[date]:
        if not date_str:
            return None
        for fmt in ["%Y-%m-%dT%H:%M:%S", "%Y-%m-%d"]:
            try:
                return datetime.strptime(date_str[:19] if len(date_str) > 10 else date_str, fmt).date()
            except (ValueError, IndexError):
                continue
        return None

    async def validate(self) -> bool:
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                response = await client.get("https://huggingface.co/api/models?limit=1")
                return response.status_code == 200
        except Exception:
            return False