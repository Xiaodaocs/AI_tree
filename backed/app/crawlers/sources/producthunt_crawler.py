from datetime import date, datetime, timezone
from typing import Any, Optional

import feedparser
import httpx
import structlog

from app.crawlers.base import BaseCrawler, CrawlResult

logger = structlog.get_logger()

AI_KEYWORDS = [
    "ai", "llm", "gpt", "claude", "gemini", "llama", "mistral", "qwen",
    "deepseek", "chatgpt", "copilot", "codex", "cursor", "agent",
    "transformer", "fine-tun", "embedding", "rag", "prompt",
    "diffusion", "stable diffusion", "midjourney", "dall-e", "sora",
    "text-to-image", "text-to-video", "image generat", "video generat",
    "speech", "whisper", "text-to-speech", "voice", "multimodal",
    "neural", "deep learn", "machine learn", "generative",
    "artificial intelligence", "chatbot", "automation", "workflow",
    "coder", "coding", "developer", "low-code", "no-code",
    "data", "analytics", "search", "summar", "writing",
    "design", "synthesi",
    "anthropic", "cohere", "stability", "runway", "perplexity",
    "groq", "cerebras", "hugging face", "openai", "google ai",
    "meta ai", "microsoft ai", "nvidia ai",
]


class ProductHuntCrawler(BaseCrawler):
    source = "producthunt"
    name = "Product Hunt AI Products"

    FEED_URL = "https://www.producthunt.com/feed"

    async def crawl(self, **kwargs: Any) -> list[CrawlResult]:
        since = kwargs.get("since")
        max_results = kwargs.get("max_results", 100)

        async with httpx.AsyncClient(
            timeout=30,
            headers={"User-Agent": "Mozilla/5.0 (compatible; AIEvolution/1.0)"},
        ) as client:
            try:
                response = await client.get(self.FEED_URL)
                response.raise_for_status()
                feed = feedparser.parse(response.text)
            except Exception as e:
                logger.error("ProductHunt feed fetch failed", error=str(e))
                return []

        results: list[CrawlResult] = []
        for entry in feed.entries:
            if len(results) >= max_results:
                break

            title = entry.get("title", "")
            summary = entry.get("summary") or entry.get("description") or ""
            link = entry.get("link", "")

            if not self._is_ai_related(title, summary):
                continue

            pub_date = self._parse_date(entry)
            if since and pub_date and pub_date < since.date():
                continue

            results.append(CrawlResult(
                source=self.source,
                title=title,
                summary=summary[:2000] if summary else "",
                date=pub_date or date.today(),
                url=link,
                source_id=entry.get("id", link),
                tags=["ai_product", "producthunt"],
                metadata={
                    "feed": "producthunt",
                    "author": entry.get("author", ""),
                    "published": entry.get("published", ""),
                },
            ))

        logger.info("ProductHunt crawl complete", total=len(results))
        return results

    @staticmethod
    def _is_ai_related(title: str, summary: str) -> bool:
        text = f"{title} {summary}".lower()
        for kw in AI_KEYWORDS:
            if kw in text:
                return True
        return False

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