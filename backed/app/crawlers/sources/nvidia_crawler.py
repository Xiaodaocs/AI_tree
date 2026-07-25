from datetime import date, datetime
from typing import Any, Optional

import httpx
import structlog

from app.crawlers.base import BaseCrawler, CrawlResult
from app.config import settings

logger = structlog.get_logger()


class NvidiaCrawler(BaseCrawler):
    source = "nvidia"
    name = "Nvidia Blog Crawler"

    async def crawl(self, **kwargs: Any) -> list[CrawlResult]:
        max_results = kwargs.get("max_results", 30)

        async with httpx.AsyncClient(timeout=settings.crawl_request_timeout) as client:
            return await self._fetch_blog(client, max_results)

    async def _fetch_blog(
        self, client: httpx.AsyncClient, max_results: int
    ) -> list[CrawlResult]:
        url = "https://blogs.nvidia.com/wp-json/wp/v2/posts"
        params = {"per_page": min(max_results, 30), "_embed": "true"}

        try:
            response = await client.get(url, params=params)
            response.raise_for_status()
            posts = response.json()

            results = []
            for post in posts:
                pub_date = datetime.strptime(
                    post.get("date", "")[:10], "%Y-%m-%d"
                ).date()
                excerpt = post.get("excerpt", {}).get("rendered", "")
                description = self._strip_html(excerpt)[:2000]

                results.append(CrawlResult(
                    source=self.source,
                    title=self._strip_html(post.get("title", {}).get("rendered", "Untitled")),
                    summary=description,
                    date=pub_date,
                    url=post.get("link"),
                    source_id=str(post.get("id")),
                    tags=["nvidia", "hardware"],
                    metadata={
                        "categories": [c.get("name") for c in post.get("_embedded", {}).get("wp:term", [[]])[0]],
                    },
                ))
            return results
        except Exception as e:
            logger.error("Nvidia blog fetch error", error=str(e))
            return []

    @staticmethod
    def _strip_html(text: str) -> str:
        import re
        return re.sub(r"<[^>]+>", "", text).strip()

    async def validate(self) -> bool:
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                response = await client.get("https://blogs.nvidia.com/wp-json/wp/v2/posts?per_page=1")
                return response.status_code == 200
        except Exception:
            return False