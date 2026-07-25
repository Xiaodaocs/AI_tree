from datetime import date, datetime
from typing import Any, Optional

import httpx
import structlog

from app.crawlers.base import BaseCrawler, CrawlResult
from app.config import settings

logger = structlog.get_logger()


class ChineseMediaCrawler(BaseCrawler):
    source = "chinese_media"
    name = "Chinese Media Crawler"

    async def crawl(self, **kwargs: Any) -> list[CrawlResult]:
        max_results = kwargs.get("max_results", 30)

        async with httpx.AsyncClient(timeout=settings.crawl_request_timeout) as client:
            results = await self._fetch_jiqizhixin(client, max_results)
            results += await self._fetch_36kr(client, max_results)
        return results

    async def _fetch_jiqizhixin(
        self, client: httpx.AsyncClient, max_results: int
    ) -> list[CrawlResult]:
        url = "https://www.jiqizhixin.com/api/v2/articles"
        params = {"page": 1, "per_page": min(max_results, 30)}

        try:
            response = await client.get(url, params=params)
            response.raise_for_status()
            data = response.json()

            results = []
            for article in data.get("data", []):
                pub_date = self._parse_date(article.get("published_at"))
                results.append(CrawlResult(
                    source=self.source,
                    title=article.get("title", "Untitled"),
                    summary=article.get("excerpt", "")[:2000],
                    date=pub_date or date.today(),
                    url=f"https://www.jiqizhixin.com/articles/{article.get('id', '')}",
                    source_id=f"jiqizhixin_{article.get('id')}",
                    tags=["chinese_media", "jiqizhixin"],
                    metadata={
                        "author": article.get("author", ""),
                        "views": article.get("views", 0),
                    },
                ))
            return results
        except Exception as e:
            logger.error("Jiqizhixin fetch error", error=str(e))
            return []

    async def _fetch_36kr(
        self, client: httpx.AsyncClient, max_results: int
    ) -> list[CrawlResult]:
        url = "https://gateway.36kr.com/api/mis/nav/search/flow"
        payload = {
            "param": {
                "searchType": "article",
                "pageSize": min(max_results, 20),
                "pageEvent": 1,
                "siteId": 1,
                "type": 0,
                "keyword": "AI",
            }
        }

        try:
            response = await client.post(url, json=payload)
            response.raise_for_status()
            data = response.json()

            results = []
            for item in data.get("data", {}).get("itemList", []):
                item_data = item.get("templateMaterial", item)
                results.append(CrawlResult(
                    source=self.source,
                    title=item_data.get("widgetTitle", item_data.get("title", "Untitled")),
                    summary=item_data.get("widgetContent", "")[:2000],
                    date=date.today(),
                    url=f"https://36kr.com/p/{item.get('itemId', '')}",
                    source_id=f"36kr_{item.get('itemId')}",
                    tags=["chinese_media", "36kr"],
                    metadata={
                        "author": item_data.get("authorName", ""),
                    },
                ))
            return results
        except Exception as e:
            logger.error("36kr fetch error", error=str(e))
            return []

    @staticmethod
    def _parse_date(date_str: Optional[str]) -> Optional[date]:
        if not date_str:
            return None
        for fmt in ["%Y-%m-%dT%H:%M:%S", "%Y-%m-%d %H:%M:%S", "%Y-%m-%d"]:
            try:
                return datetime.strptime(date_str[:19], fmt).date()
            except (ValueError, IndexError):
                continue
        return None

    async def validate(self) -> bool:
        return True