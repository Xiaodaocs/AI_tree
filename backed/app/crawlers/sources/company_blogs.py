import re
from datetime import date, datetime
from typing import Any, Optional

import httpx
import structlog

from app.crawlers.base import BaseCrawler, CrawlResult
from app.config import settings

logger = structlog.get_logger()

COMPANY_SOURCES: list[dict[str, Any]] = [
    {
        "key": "anthropic",
        "name": "Anthropic Research",
        "country": "美国",
        "tags": ["anthropic", "claude", "official_blog"],
        "url": "https://www.anthropic.com/research",
        "api_url": None,
        "parser": "html",
        "title_selector": r'<a[^>]*href="(/research/[^"]*)"[^>]*>\s*<h[23][^>]*>([^<]+)</h[23]',
    },
    {
        "key": "xai",
        "name": "xAI (Grok)",
        "country": "美国",
        "tags": ["xai", "grok", "official_blog"],
        "url": "https://x.ai/blog",
        "api_url": None,
        "parser": "html",
        "title_selector": r'<a[^>]*href="(/blog/[^"]*)"[^>]*>([^<]*)</a>',
    },
    {
        "key": "deepseek",
        "name": "DeepSeek",
        "country": "中国",
        "tags": ["deepseek", "china_llm", "official_blog"],
        "url": "https://api-docs.deepseek.com/news",
        "api_url": "https://api-docs.deepseek.com/api/news?page=1&page_size=20",
        "parser": "api",
        "api_result_key": "data",
        "api_title_key": "title",
        "api_summary_key": "summary",
        "api_date_key": "published_at",
        "api_url_template": "https://api-docs.deepseek.com/news/{id}",
    },
    {
        "key": "zhipu",
        "name": "智谱AI (GLM)",
        "country": "中国",
        "tags": ["zhipu", "glm", "china_llm", "official_blog"],
        "url": "https://open.bigmodel.cn/dev/api/news",
        "api_url": "https://open.bigmodel.cn/api/news?page=1&page_size=20",
        "parser": "api",
        "api_result_key": "data",
        "api_title_key": "title",
        "api_summary_key": "summary",
        "api_date_key": "published_at",
        "api_url_template": "https://open.bigmodel.cn/news/{id}",
    },
    {
        "key": "moonshot",
        "name": "月之暗面 (Kimi)",
        "country": "中国",
        "tags": ["moonshot", "kimi", "china_llm", "official_blog"],
        "url": "https://www.moonshot.cn/news",
        "api_url": None,
        "parser": "html",
        "title_selector": r'<a[^>]*href="(/news/[^"]*)"[^>]*>\s*<h[23][^>]*>([^<]+)</h[23]',
    },
    {
        "key": "baidu_ai",
        "name": "百度AI (文心)",
        "country": "中国",
        "tags": ["baidu", "wenxin", "china_llm", "official_blog"],
        "url": "https://yiyan.baidu.com/news",
        "api_url": None,
        "parser": "html",
        "title_selector": r'<a[^>]*href="(/news/[^"]*)"[^>]*>\s*<h[23][^>]*>([^<]+)</h[23]',
    },
    {
        "key": "alibaba_qwen",
        "name": "阿里通义千问 (Qwen)",
        "country": "中国",
        "tags": ["alibaba", "qwen", "china_llm", "official_blog"],
        "url": "https://tongyi.aliyun.com/news",
        "api_url": None,
        "parser": "html",
        "title_selector": r'<a[^>]*href="(/news/[^"]*)"[^>]*>\s*<h[23][^>]*>([^<]+)</h[23]',
    },
    {
        "key": "bytedance_doubao",
        "name": "字节豆包",
        "country": "中国",
        "tags": ["bytedance", "doubao", "china_llm", "official_blog"],
        "url": "https://www.doubao.com/blog",
        "api_url": None,
        "parser": "html",
        "title_selector": r'<a[^>]*href="(/blog/[^"]*)"[^>]*>\s*<h[23][^>]*>([^<]+)</h[23]',
    },
    {
        "key": "minimax",
        "name": "MiniMax",
        "country": "中国",
        "tags": ["minimax", "china_llm", "official_blog"],
        "url": "https://www.minimaxi.com/news",
        "api_url": None,
        "parser": "html",
        "title_selector": r'<a[^>]*href="(/news/[^"]*)"[^>]*>\s*<h[23][^>]*>([^<]+)</h[23]',
    },
    {
        "key": "baichuan",
        "name": "百川智能",
        "country": "中国",
        "tags": ["baichuan", "china_llm", "official_blog"],
        "url": "https://www.baichuan-ai.com/news",
        "api_url": None,
        "parser": "html",
        "title_selector": r'<a[^>]*href="(/news/[^"]*)"[^>]*>\s*<h[23][^>]*>([^<]+)</h[23]',
    },
    {
        "key": "iflytek",
        "name": "科大讯飞 (星火)",
        "country": "中国",
        "tags": ["iflytek", "spark", "china_llm", "official_blog"],
        "url": "https://www.xfyun.cn/news",
        "api_url": None,
        "parser": "html",
        "title_selector": r'<a[^>]*href="(/news/[^"]*)"[^>]*>\s*<h[23][^>]*>([^<]+)</h[23]',
    },
    {
        "key": "runway",
        "name": "Runway",
        "country": "美国",
        "tags": ["runway", "video", "official_blog"],
        "url": "https://runwayml.com/blog",
        "api_url": None,
        "parser": "html",
        "title_selector": r'<a[^>]*href="(/blog/[^"]*)"[^>]*>\s*<h[23][^>]*>([^<]+)</h[23]',
    },
    {
        "key": "elevenlabs",
        "name": "ElevenLabs",
        "country": "美国",
        "tags": ["elevenlabs", "audio", "official_blog"],
        "url": "https://elevenlabs.io/blog",
        "api_url": None,
        "parser": "html",
        "title_selector": r'<a[^>]*href="(/blog/[^"]*)"[^>]*>\s*<h[23][^>]*>([^<]+)</h[23]',
    },
    {
        "key": "suno",
        "name": "Suno",
        "country": "美国",
        "tags": ["suno", "music", "official_blog"],
        "url": "https://suno.com/blog",
        "api_url": None,
        "parser": "html",
        "title_selector": r'<a[^>]*href="(/blog/[^"]*)"[^>]*>\s*<h[23][^>]*>([^<]+)</h[23]',
    },
    {
        "key": "midjourney",
        "name": "Midjourney",
        "country": "美国",
        "tags": ["midjourney", "image_gen", "official_blog"],
        "url": "https://docs.midjourney.com",
        "api_url": None,
        "parser": "html",
        "title_selector": r'<a[^>]*href="(/docs/[^"]*)"[^>]*>([^<]*)</a>',
    },
    {
        "key": "pika",
        "name": "Pika",
        "country": "美国",
        "tags": ["pika", "video", "official_blog"],
        "url": "https://pika.art/blog",
        "api_url": None,
        "parser": "html",
        "title_selector": r'<a[^>]*href="(/blog/[^"]*)"[^>]*>\s*<h[23][^>]*>([^<]+)</h[23]',
    },
    {
        "key": "black_forest_labs",
        "name": "Black Forest Labs (Flux)",
        "country": "欧洲",
        "tags": ["flux", "image_gen", "official_blog"],
        "url": "https://blackforestlabs.ai/blog/",
        "api_url": None,
        "parser": "html",
        "title_selector": r'<a[^>]*href="(https://blackforestlabs[^"]*)"[^>]*>\s*<h[23][^>]*>([^<]+)</h[23]',
    },
]


class CompanyBlogsCrawler(BaseCrawler):
    source = "company_blogs"
    name = "AI Company Blogs Crawler"

    async def crawl(self, **kwargs: Any) -> list[CrawlResult]:
        max_results = kwargs.get("max_results", 30)
        specific_keys = kwargs.get("keys", None)

        sources = COMPANY_SOURCES
        if specific_keys:
            key_set = set(specific_keys)
            sources = [s for s in COMPANY_SOURCES if s["key"] in key_set]

        async with httpx.AsyncClient(timeout=settings.crawl_request_timeout) as client:
            results = []
            for source_config in sources:
                try:
                    if source_config["parser"] == "api":
                        items = await self._fetch_api(client, source_config, max_results)
                    else:
                        items = await self._fetch_html(client, source_config, max_results)
                    results.extend(items)
                    logger.info(
                        "Company blog crawled",
                        key=source_config["key"],
                        count=len(items),
                    )
                except Exception as e:
                    logger.error(
                        "Company blog crawl error",
                        key=source_config["key"],
                        error=str(e),
                    )
            return results

    async def _fetch_api(
        self,
        client: httpx.AsyncClient,
        config: dict[str, Any],
        max_results: int,
    ) -> list[CrawlResult]:
        api_url = config.get("api_url")
        if not api_url:
            return []

        try:
            response = await client.get(api_url, follow_redirects=True)
            response.raise_for_status()
            data = response.json()

            items = data.get(config.get("api_result_key", "data"), [])
            if isinstance(items, dict):
                items = items.get("items", list(items.values()))
            if not isinstance(items, list):
                return []

            results = []
            for item in items[:max_results]:
                title = self._get_nested(item, config.get("api_title_key", "title"))
                summary = (
                    self._get_nested(item, config.get("api_summary_key", "summary"))
                    or ""
                )[:2000]
                date_str = self._get_nested(
                    item, config.get("api_date_key", "published_at")
                )
                article_id = self._get_nested(item, "id") or self._get_nested(
                    item, "slug"
                )

                url_template = config.get("api_url_template")
                if url_template and article_id:
                    article_url = url_template.format(
                        id=article_id, slug=article_id
                    )
                else:
                    article_url = config["url"]

                results.append(
                    CrawlResult(
                        source=self.source,
                        title=title or "Untitled",
                        summary=summary,
                        date=self._parse_date(date_str),
                        url=article_url,
                        source_id=f"{config['key']}_{article_id}",
                        tags=config.get("tags", []),
                        metadata={
                            "company": config["name"],
                            "country": config.get("country", ""),
                        },
                    )
                )
            return results
        except Exception as e:
            logger.warning("API fetch failed", key=config["key"], error=str(e))
            return []

    async def _fetch_html(
        self,
        client: httpx.AsyncClient,
        config: dict[str, Any],
        max_results: int,
    ) -> list[CrawlResult]:
        try:
            response = await client.get(config["url"], follow_redirects=True)
            response.raise_for_status()
            html = response.text
        except Exception as e:
            logger.warning("HTML fetch failed", key=config["key"], error=str(e))
            return []

        pattern = config.get("title_selector")
        if not pattern:
            return []

        matches = re.findall(pattern, html, re.IGNORECASE | re.DOTALL)
        if not matches:
            return []

        results = []
        seen = set()
        for match in matches[:max_results]:
            if len(match) >= 2:
                href, title = match[0], match[1]
            else:
                continue

            title = self._strip_html(title).strip()
            if not title or title in seen:
                continue
            seen.add(title)

            base_url = config["url"]
            domain = re.match(r"https?://[^/]+", base_url)
            if domain:
                full_url = (
                    href if href.startswith("http") else domain.group(0) + href
                )
            else:
                full_url = base_url

            results.append(
                CrawlResult(
                    source=self.source,
                    title=title,
                    summary=title[:2000],
                    date=date.today(),
                    url=full_url,
                    source_id=f"{config['key']}_{self._hash_title(title)}",
                    tags=config.get("tags", []),
                    metadata={
                        "company": config["name"],
                        "country": config.get("country", ""),
                    },
                )
            )

        return results

    @staticmethod
    def _get_nested(data: dict, key: str) -> Optional[str]:
        if not data or not key:
            return None
        for part in key.split("."):
            if isinstance(data, dict):
                data = data.get(part)
            else:
                return None
        return str(data) if data is not None else None

    @staticmethod
    def _strip_html(text: str) -> str:
        return re.sub(r"<[^>]+>", "", text).strip()

    @staticmethod
    def _hash_title(title: str) -> str:
        import hashlib

        return hashlib.md5(title.encode()).hexdigest()[:12]

    @staticmethod
    def _parse_date(date_str: Optional[str]) -> Optional[date]:
        if not date_str:
            return None
        fmts = [
            "%Y-%m-%dT%H:%M:%S",
            "%Y-%m-%dT%H:%M:%SZ",
            "%Y-%m-%d %H:%M:%S",
            "%Y-%m-%d",
        ]
        for fmt in fmts:
            try:
                s = date_str[:19] if len(date_str) > 10 else date_str[:10]
                return datetime.strptime(s, fmt).date()
            except (ValueError, IndexError):
                continue
        return None

    async def validate(self) -> bool:
        return True