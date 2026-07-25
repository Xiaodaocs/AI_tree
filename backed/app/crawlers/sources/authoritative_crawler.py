from datetime import date, datetime, timezone
from typing import Any, Optional

import httpx
from bs4 import BeautifulSoup
import structlog

from app.crawlers.base import BaseCrawler, CrawlResult
from app.config import settings

logger = structlog.get_logger()


class StanfordHAICrawler(BaseCrawler):
    source = "stanford_hai"
    name = "Stanford HAI Blog"

    BLOG_URL = "https://hai.stanford.edu/news/blog"

    async def crawl(self, **kwargs: Any) -> list[CrawlResult]:
        max_results = kwargs.get("max_results", 30)

        async with httpx.AsyncClient(
            timeout=settings.crawl_request_timeout,
            headers={"User-Agent": settings.crawl_user_agents[0]},
        ) as client:
            try:
                response = await client.get(self.BLOG_URL)
                response.raise_for_status()
            except Exception as e:
                logger.error("Stanford HAI fetch failed", error=str(e))
                return []

            soup = BeautifulSoup(response.text, "html.parser")
            results: list[CrawlResult] = []

            articles = soup.select("article, .views-row, .node, .post, .card, .blog-item")
            if not articles:
                articles = soup.select("a[href*='/news/']")

            for article in articles:
                if len(results) >= max_results:
                    break

                title_el = article.select_one("h2, h3, .title, .card-title, .post-title")
                title = title_el.get_text(strip=True) if title_el else ""

                link_el = article.find("a") if article.name != "a" else article
                link = ""
                if link_el and link_el.get("href"):
                    href = link_el["href"]
                    link = href if href.startswith("http") else f"https://hai.stanford.edu{href}"

                summary_el = article.select_one(".summary, .description, .card-text, .post-excerpt, p")
                summary = summary_el.get_text(strip=True) if summary_el else ""

                date_el = article.select_one("time, .date, .post-date, .published-date")
                pub_date = None
                if date_el:
                    date_str = date_el.get("datetime") or date_el.get_text(strip=True)
                    pub_date = self._parse_date(date_str)

                if not title:
                    continue

                results.append(CrawlResult(
                    source=self.source,
                    title=title,
                    summary=summary[:2000] if summary else "",
                    date=pub_date or date.today(),
                    url=link,
                    source_id=f"hai_{hash(link or title)}",
                    tags=["authoritative", "stanford", "research"],
                    metadata={
                        "source_name": "Stanford HAI",
                        "source_type": "academic_institute",
                    },
                ))

            logger.info("Stanford HAI crawl complete", total=len(results))
            return results

    @staticmethod
    def _parse_date(date_str: str) -> Optional[date]:
        if not date_str:
            return None
        for fmt in ["%Y-%m-%d", "%B %d, %Y", "%b %d, %Y", "%d %B %Y", "%d %b %Y"]:
            try:
                return datetime.strptime(date_str.strip(), fmt).date()
            except ValueError:
                continue
        try:
            return datetime.fromisoformat(date_str.replace("Z", "+00:00")).date()
        except (ValueError, TypeError):
            pass
        return None

    async def validate(self) -> bool:
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                r = await client.get(self.BLOG_URL)
                return r.status_code == 200
        except Exception:
            return False


class CAAICrawler(BaseCrawler):
    source = "caai"
    name = "CAAI 中国人工智能学会"

    NEWS_URL = "https://www.caai.cn/index.html"

    async def crawl(self, **kwargs: Any) -> list[CrawlResult]:
        max_results = kwargs.get("max_results", 30)

        async with httpx.AsyncClient(
            timeout=settings.crawl_request_timeout,
            headers={
                "User-Agent": settings.crawl_user_agents[0],
                "Accept-Language": "zh-CN,zh;q=0.9",
            },
        ) as client:
            try:
                response = await client.get(self.NEWS_URL)
                response.raise_for_status()
            except Exception as e:
                logger.error("CAAI fetch failed", error=str(e))
                return []

            soup = BeautifulSoup(response.text, "html.parser")
            results: list[CrawlResult] = []

            news_containers = soup.select(
                ".news-list a, .news-item a, .article-list a, "
                ".list-item a, .content-list a, li a[href*='content'], "
                "a[href*='site/content']"
            )
            if not news_containers:
                news_containers = soup.select("a[href]")

            seen_urls: set[str] = set()

            for a_tag in news_containers:
                if len(results) >= max_results:
                    break

                href = a_tag.get("href", "")
                if not href or not any(kw in href for kw in ["content/", "news/", "article/", "detail/"]):
                    continue
                if href in seen_urls:
                    continue
                seen_urls.add(href)

                link = href if href.startswith("http") else f"https://www.caai.cn{href}"

                title = a_tag.get_text(strip=True)
                if not title or len(title) < 5:
                    parent = a_tag.parent
                    if parent:
                        title_el = parent.select_one("h2, h3, .title, .news-title")
                        if title_el:
                            title = title_el.get_text(strip=True)

                if not title or len(title) < 5:
                    continue

                results.append(CrawlResult(
                    source=self.source,
                    title=title,
                    summary="",
                    date=date.today(),
                    url=link,
                    source_id=f"caai_{hash(link)}",
                    tags=["authoritative", "caai", "academic"],
                    metadata={
                        "source_name": "CAAI",
                        "source_type": "academic_society",
                    },
                ))

            logger.info("CAAI crawl complete", total=len(results))
            return results

    async def validate(self) -> bool:
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                r = await client.get(self.NEWS_URL)
                return r.status_code == 200
        except Exception:
            return False


class AuthoritativeAggregator(BaseCrawler):
    """聚合抓取所有权威机构数据源"""

    source = "authoritative"
    name = "Authoritative Sources Aggregator"

    def __init__(self):
        super().__init__()
        self._stanford = StanfordHAICrawler()
        self._caai = CAAICrawler()

    async def crawl(self, **kwargs: Any) -> list[CrawlResult]:
        max_results = kwargs.get("max_results", 60)
        per_source = max_results // 2

        results: list[CrawlResult] = []

        stanford_results = await self._stanford.crawl(max_results=per_source)
        results.extend(stanford_results)

        caai_results = await self._caai.crawl(max_results=per_source)
        results.extend(caai_results)

        logger.info(
            "Authoritative aggregation complete",
            stanford=len(stanford_results),
            caai=len(caai_results),
            total=len(results),
        )
        return results

    async def validate(self) -> bool:
        return await self._stanford.validate() or await self._caai.validate()