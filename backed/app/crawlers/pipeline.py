import hashlib
from typing import Any

from app.crawlers.base import CrawlResult

import structlog

logger = structlog.get_logger()


class CrawlPipeline:
    async def run(self, raw_results: list[CrawlResult]) -> list[dict[str, Any]]:
        processed = []
        seen_hashes: set[str] = set()

        for item in raw_results:
            content_hash = self._compute_hash(item.title, item.summary)
            if content_hash in seen_hashes:
                logger.debug("Duplicate skipped", title=item.title)
                continue
            seen_hashes.add(content_hash)

            processed.append({
                **item.to_dict(),
                "content_hash": content_hash,
            })

        logger.info("Pipeline processed", raw=len(raw_results), after_dedup=len(processed))
        return processed

    @staticmethod
    def _compute_hash(title: str, summary: str | None) -> str:
        text = f"{title}||{summary or ''}"
        return hashlib.sha256(text.encode()).hexdigest()