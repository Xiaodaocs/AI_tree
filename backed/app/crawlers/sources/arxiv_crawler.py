from datetime import date, datetime
from typing import Any, Optional

import httpx
import structlog

from app.crawlers.base import BaseCrawler, CrawlResult
from app.config import settings

logger = structlog.get_logger()


class ArxivCrawler(BaseCrawler):
    source = "arxiv"
    name = "arXiv API Crawler"

    async def crawl(self, **kwargs: Any) -> list[CrawlResult]:
        max_results = kwargs.get("max_results", settings.arxiv_max_results)
        categories = kwargs.get("categories", settings.arxiv_categories)

        results = []
        for category in categories:
            items = await self._fetch_category(category, max_results)
            results.extend(items)

        logger.info("arXiv crawl complete", total=len(results))
        return results

    async def _fetch_category(self, category: str, max_results: int) -> list[CrawlResult]:
        url = "http://export.arxiv.org/api/query"
        params = {
            "search_query": f"cat:{category}",
            "start": 0,
            "max_results": min(max_results, 100),
            "sortBy": "submittedDate",
            "sortOrder": "descending",
        }

        try:
            async with httpx.AsyncClient(timeout=settings.crawl_request_timeout) as client:
                response = await client.get(url, params=params)
                response.raise_for_status()
                return self._parse_response(response.text, category)
        except Exception as e:
            logger.error("arXiv fetch error", category=category, error=str(e))
            return []

    def _parse_response(self, xml_text: str, category: str) -> list[CrawlResult]:
        import xml.etree.ElementTree as ET

        results = []
        ns = {
            "atom": "http://www.w3.org/2005/Atom",
            "arxiv": "http://arxiv.org/schemas/atom",
        }

        try:
            root = ET.fromstring(xml_text)
            for entry in root.findall("atom:entry", ns):
                title = entry.find("atom:title", ns)
                summary = entry.find("atom:summary", ns)
                link = entry.find("atom:link", ns)
                published = entry.find("atom:published", ns)
                arxiv_id = entry.find("atom:id", ns)

                pub_date = date.today()
                if published is not None and published.text:
                    try:
                        pub_date = datetime.fromisoformat(
                            published.text.replace("Z", "+00:00")
                        ).date()
                    except ValueError:
                        pass

                results.append(CrawlResult(
                    source=self.source,
                    title=title.text.strip() if title is not None and title.text else "Untitled",
                    summary=summary.text.strip() if summary is not None and summary.text else "",
                    date=pub_date,
                    url=link.attrib.get("href") if link is not None else None,
                    source_id=arxiv_id.text.strip() if arxiv_id is not None and arxiv_id.text else None,
                    tags=[category],
                    metadata={"category": category},
                ))
        except ET.ParseError as e:
            logger.error("arXiv parse error", error=str(e))

        return results

    async def validate(self) -> bool:
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                response = await client.get("http://export.arxiv.org/api/query?search_query=cat:cs.AI&max_results=1")
                return response.status_code == 200
        except Exception:
            return False