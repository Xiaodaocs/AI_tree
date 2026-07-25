from datetime import date, datetime
from typing import Any, Optional

import httpx
import structlog

from app.crawlers.base import BaseCrawler, CrawlResult
from app.config import settings

logger = structlog.get_logger()


class HackerNewsCrawler(BaseCrawler):
    source = "hackernews"
    name = "Hacker News API Crawler"

    async def crawl(self, **kwargs: Any) -> list[CrawlResult]:
        max_results = kwargs.get("max_results", 50)
        since = kwargs.get("since")

        async with httpx.AsyncClient(timeout=settings.crawl_request_timeout) as client:
            response = await client.get(
                "https://hacker-news.firebaseio.com/v0/topstories.json"
            )
            response.raise_for_status()
            story_ids = response.json()[:max_results]

            results = []
            for story_id in story_ids:
                result = await self._fetch_story(client, story_id, since)
                if result:
                    results.append(result)

        logger.info("HackerNews crawl complete", total=len(results))
        return results

    async def _fetch_story(
        self,
        client: httpx.AsyncClient,
        story_id: int,
        since: Optional[datetime],
    ) -> Optional[CrawlResult]:
        try:
            response = await client.get(
                f"https://hacker-news.firebaseio.com/v0/item/{story_id}.json"
            )
            response.raise_for_status()
            story = response.json()

            if not story or story.get("type") != "story":
                return None

            pub_date = date.fromtimestamp(story.get("time", 0))
            if since and pub_date < since.date():
                return None

            return CrawlResult(
                source=self.source,
                title=story.get("title", "Untitled"),
                summary="",
                date=pub_date,
                url=story.get("url"),
                source_id=str(story_id),
                tags=["hackernews"],
                metadata={"score": story.get("score", 0), "descendants": story.get("descendants", 0)},
            )
        except Exception as e:
            logger.error("HN story fetch error", story_id=story_id, error=str(e))
            return None

    async def validate(self) -> bool:
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                response = await client.get(
                    "https://hacker-news.firebaseio.com/v0/maxitem.json"
                )
                return response.status_code == 200
        except Exception:
            return False