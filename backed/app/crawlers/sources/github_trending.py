from datetime import date, datetime, timezone
from typing import Any, Optional

import httpx
import structlog

from app.crawlers.base import BaseCrawler, CrawlResult
from app.config import settings

logger = structlog.get_logger()


class GitHubTrendingCrawler(BaseCrawler):
    source = "github"
    name = "GitHub Trending Crawler"

    async def crawl(self, **kwargs: Any) -> list[CrawlResult]:
        languages = kwargs.get("languages", settings.github_trending_languages)
        topics = kwargs.get("topics", settings.github_search_topics)
        max_results = kwargs.get("max_results", 30)

        results = []
        async with httpx.AsyncClient(timeout=settings.crawl_request_timeout) as client:
            for language in languages:
                items = await self._fetch_trending(client, language, max_results)
                results.extend(items)

            for topic in topics:
                items = await self._fetch_topic(client, topic, max_results)
                results.extend(items)

        logger.info("GitHub crawl complete", total=len(results))
        return results

    async def _fetch_trending(
        self, client: httpx.AsyncClient, language: str, max_results: int
    ) -> list[CrawlResult]:
        url = "https://api.github.com/search/repositories"
        params = {
            "q": f"language:{language} stars:>100",
            "sort": "stars",
            "order": "desc",
            "per_page": min(max_results, 30),
        }

        try:
            response = await client.get(url, params=params)
            response.raise_for_status()
            data = response.json()
            return self._parse_repos(data.get("items", []), language)
        except Exception as e:
            logger.error("GitHub trending error", language=language, error=str(e))
            return []

    async def _fetch_topic(
        self, client: httpx.AsyncClient, topic: str, max_results: int
    ) -> list[CrawlResult]:
        url = "https://api.github.com/search/repositories"
        params = {
            "q": f"topic:{topic} stars:>50",
            "sort": "stars",
            "order": "desc",
            "per_page": min(max_results, 30),
        }

        try:
            response = await client.get(url, params=params)
            response.raise_for_status()
            data = response.json()
            return self._parse_repos(data.get("items", []), f"topic:{topic}")
        except Exception as e:
            logger.error("GitHub topic error", topic=topic, error=str(e))
            return []

    def _parse_repos(self, items: list[dict], tag: str) -> list[CrawlResult]:
        results = []
        for repo in items:
            results.append(CrawlResult(
                source=self.source,
                title=repo.get("full_name", "Unknown"),
                summary=repo.get("description") or "",
                date=date.today(),
                url=repo.get("html_url"),
                source_id=str(repo.get("id")),
                tags=[tag, repo.get("language", "").lower()],
                metadata={
                    "stars": repo.get("stargazers_count", 0),
                    "forks": repo.get("forks_count", 0),
                    "language": repo.get("language", ""),
                },
            ))
        return results

    async def validate(self) -> bool:
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                response = await client.get("https://api.github.com/rate_limit")
                return response.status_code == 200
        except Exception:
            return False