from datetime import date, datetime
from typing import Any, Optional

import httpx
import structlog

from app.crawlers.base import BaseCrawler, CrawlResult
from app.config import settings

logger = structlog.get_logger()


class TwitterCrawler(BaseCrawler):
    source = "twitter"
    name = "Twitter/X AI News Crawler"

    async def crawl(self, **kwargs: Any) -> list[CrawlResult]:
        max_results = kwargs.get("max_results", 30)

        async with httpx.AsyncClient(timeout=settings.crawl_request_timeout) as client:
            results = await self._fetch_google_news(client, max_results)
        return results

    async def _fetch_google_news(
        self, client: httpx.AsyncClient, max_results: int
    ) -> list[CrawlResult]:
        url = "https://news.google.com/rss/search"
        params = {
            "q": "artificial intelligence OR large language model OR GPT",
            "hl": "en-US",
            "gl": "US",
            "ceid": "US:en",
        }

        try:
            import feedparser
            response = await client.get(url, params=params)
            response.raise_for_status()
            feed = feedparser.parse(response.text)

            results = []
            for entry in feed.entries[:max_results]:
                pub_date = self._parse_date(entry)
                results.append(CrawlResult(
                    source=self.source,
                    title=entry.get("title", "Untitled"),
                    summary=(entry.get("summary") or "")[:2000],
                    date=pub_date or date.today(),
                    url=entry.get("link"),
                    source_id=entry.get("id") or entry.get("link"),
                    tags=["news", "ai_news"],
                    metadata={
                        "source_feed": entry.get("source", {}).get("title", ""),
                        "published": entry.get("published", ""),
                    },
                ))
            return results
        except Exception as e:
            logger.error("Twitter/news fetch error", error=str(e))
            return []

    @staticmethod
    def _parse_date(entry) -> Optional[date]:
        for field in ["published_parsed", "updated_parsed"]:
            parsed = entry.get(field)
            if parsed:
                try:
                    return date(parsed[0], parsed[1], parsed[2])
                except (ValueError, IndexError):
                    pass
        return None

    async def validate(self) -> bool:
        return True