from typing import Callable, Optional

from app.crawlers.base import BaseCrawler
from app.crawlers.sources import (
    ArxivCrawler,
    HackerNewsCrawler,
    RSSAggregator,
    GitHubTrendingCrawler,
    PapersWithCodeCrawler,
    ChineseMediaCrawler,
    NvidiaCrawler,
    HuggingFaceCrawler,
    TeslaCrawler,
    TwitterCrawler,
    CompanyBlogsCrawler,
    AuthoritativeAggregator,
    ProductHuntCrawler,
)

import structlog

logger = structlog.get_logger()

CrawlerFactory = Callable[[], BaseCrawler]


class CrawlerRegistry:
    def __init__(self):
        self._registry: dict[str, CrawlerFactory] = {}
        self._register_default_crawlers()

    def _register_default_crawlers(self):
        defaults: list[tuple[str, CrawlerFactory]] = [
            ("authoritative", lambda: AuthoritativeAggregator()),
            ("producthunt", lambda: ProductHuntCrawler()),
            ("arxiv", lambda: ArxivCrawler()),
            ("hackernews", lambda: HackerNewsCrawler()),
            ("rss", lambda: RSSAggregator()),
            ("github_trending", lambda: GitHubTrendingCrawler()),
            ("papers_with_code", lambda: PapersWithCodeCrawler()),
            ("chinese_media", lambda: ChineseMediaCrawler()),
            ("nvidia", lambda: NvidiaCrawler()),
            ("huggingface", lambda: HuggingFaceCrawler()),
            ("company_blogs", lambda: CompanyBlogsCrawler()),
            ("tesla", lambda: TeslaCrawler()),
            ("twitter", lambda: TwitterCrawler()),
        ]
        for name, factory in defaults:
            self.register(name, factory)

    def register(self, name: str, factory: CrawlerFactory):
        self._registry[name] = factory
        logger.info("Crawler registered", name=name)

    def get(self, name: str) -> Optional[BaseCrawler]:
        factory = self._registry.get(name)
        if factory:
            return factory()
        return None

    def list_sources(self) -> list[str]:
        return list(self._registry.keys())

    async def get_all(self) -> list[BaseCrawler]:
        return [factory() for factory in self._registry.values()]


crawler_registry = CrawlerRegistry()