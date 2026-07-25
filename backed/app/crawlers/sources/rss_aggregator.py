from datetime import date, datetime, timezone
from typing import Any, Optional

import feedparser
import httpx
import structlog

from app.crawlers.base import BaseCrawler, CrawlResult
from app.config import settings

logger = structlog.get_logger()


class RSSAggregator(BaseCrawler):
    source = "rss"
    name = "RSS Feed Aggregator"

    async def crawl(self, **kwargs: Any) -> list[CrawlResult]:
        since = kwargs.get("since")
        feeds = []

        for category, urls in settings.rss_feeds.items():
            for url in urls:
                feeds.append((category, url))

        results = []
        async with httpx.AsyncClient(timeout=settings.crawl_request_timeout) as client:
            for category, url in feeds:
                items = await self._fetch_feed(client, url, category, since)
                results.extend(items)

        logger.info("RSS crawl complete", total=len(results), feeds=len(feeds))
        return results

    async def _fetch_feed(
        self,
        client: httpx.AsyncClient,
        url: str,
        category: str,
        since: Optional[datetime],
    ) -> list[CrawlResult]:
        try:
            response = await client.get(url)
            response.raise_for_status()
            feed = feedparser.parse(response.text)

            results = []
            for entry in feed.entries:
                pub_date = self._parse_date(entry)

                if since and pub_date and pub_date < since.date():
                    continue

                results.append(CrawlResult(
                    source=self.source,
                    title=entry.get("title", "Untitled"),
                    summary=entry.get("summary") or entry.get("description") or "",
                    date=pub_date or date.today(),
                    url=entry.get("link"),
                    source_id=entry.get("id", entry.get("link")),
                    tags=[category],
                    metadata={
                        "feed_url": url,
                        "feed_category": category,
                        "author": entry.get("author", ""),
                    },
                ))
            return results
        except Exception as e:
            logger.error("RSS feed error", url=url, error=str(e))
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