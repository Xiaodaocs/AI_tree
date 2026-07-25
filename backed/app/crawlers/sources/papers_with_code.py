from datetime import date, datetime
from typing import Any, Optional

import httpx
import structlog

from app.crawlers.base import BaseCrawler, CrawlResult
from app.config import settings

logger = structlog.get_logger()


class PapersWithCodeCrawler(BaseCrawler):
    source = "papers_with_code"
    name = "Papers With Code Crawler"

    async def crawl(self, **kwargs: Any) -> list[CrawlResult]:
        max_results = kwargs.get("max_results", 30)

        async with httpx.AsyncClient(timeout=settings.crawl_request_timeout) as client:
            return await self._fetch_papers(client, max_results)

    async def _fetch_papers(
        self, client: httpx.AsyncClient, max_results: int
    ) -> list[CrawlResult]:
        url = "https://paperswithcode.com/api/v1/papers/"
        params = {
            "ordering": "-pub_date",
            "items_per_page": min(max_results, 50),
        }

        try:
            response = await client.get(url, params=params)
            response.raise_for_status()
            data = response.json()

            results = []
            for paper in data.get("results", []):
                pub_date = self._parse_date(paper.get("published"))
                results.append(CrawlResult(
                    source=self.source,
                    title=paper.get("title", "Untitled"),
                    summary=paper.get("abstract", "")[:2000],
                    date=pub_date or date.today(),
                    url=paper.get("url_pdf") or paper.get("url_abs"),
                    source_id=paper.get("id"),
                    tags=["paper", "papers_with_code"],
                    metadata={
                        "authors": paper.get("authors", []),
                        "conference": paper.get("conference", ""),
                        "stars": paper.get("stars", 0),
                    },
                ))
            return results
        except Exception as e:
            logger.error("PapersWithCode fetch error", error=str(e))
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
                response = await client.get("https://paperswithcode.com/api/v1/papers/?items_per_page=1")
                return response.status_code == 200
        except Exception:
            return False