import asyncio
import hashlib
from datetime import datetime, timezone
from decimal import Decimal
from typing import Any, Optional

import structlog
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.crawlers.base import BaseCrawler, CrawlResult
from app.crawlers.registry import crawler_registry
from app.models.event import Event
from app.models.crawl_log import CrawlLog
from app.schemas.event import EventCreate
from app.analysis.pipeline import AnalysisPipeline

logger = structlog.get_logger()

SUMMARIZE_CONCURRENCY = 5


PRIMARY_SOURCES = {"authoritative", "producthunt"}


class CrawlEngine:
    def __init__(self, session_factory: async_sessionmaker):
        self.session_factory = session_factory
        self.registry = crawler_registry
        self.analysis = AnalysisPipeline(session_factory)

    async def run(
        self,
        sources: Optional[list[str]] = None,
        max_results: int = 50,
        crawl_type: str = "manual",
    ) -> dict[str, Any]:
        log_id = None
        crawl_started = datetime.now(timezone.utc)
        source_stats: dict[str, dict] = {}
        error_log: list[dict] = []

        try:
            async with self.session_factory() as db:
                crawl_log = CrawlLog(
                    crawl_type=crawl_type,
                    started_at=crawl_started,
                    status="running",
                )
                db.add(crawl_log)
                await db.commit()
                await db.refresh(crawl_log)
                log_id = crawl_log.id

            raw_results = await self._crawl_sources(sources, max_results, source_stats, error_log)
            logger.info("Crawl phase complete", total=len(raw_results), sources=len(source_stats))

            deduped = await self._deduplicate(raw_results)
            logger.info("Dedup phase complete", before=len(raw_results), after=len(deduped))

            analyzed = await self._analyze(deduped)
            logger.info("Analysis phase complete", count=len(analyzed))

            saved_count = await self._store(analyzed, log_id)
            logger.info("Store phase complete", saved=saved_count)

            async with self.session_factory() as db:
                result = await db.execute(select(CrawlLog).where(CrawlLog.id == log_id))
                log = result.scalar_one()
                log.status = "success"
                log.finished_at = datetime.now(timezone.utc)
                log.total_crawled = len(raw_results)
                log.after_dedup = len(deduped)
                log.analyzed_count = len(analyzed)
                log.saved_count = saved_count
                log.error_count = len(error_log)
                log.source_stats = source_stats
                log.error_log = error_log
                log.duration_seconds = Decimal(
                    str(round((datetime.now(timezone.utc) - crawl_started).total_seconds(), 2))
                )
                await db.commit()

            await self._save_tree_snapshot(str(log_id), saved_count)
            await self._broadcast_crawl_complete(str(log_id), saved_count, source_stats)

            return {
                "status": "success",
                "crawl_id": str(log_id),
                "total_crawled": len(raw_results),
                "after_dedup": len(deduped),
                "analyzed": len(analyzed),
                "saved": saved_count,
                "errors": len(error_log),
                "source_stats": source_stats,
                "duration_seconds": log.duration_seconds,
            }

        except Exception as e:
            logger.error("Crawl engine failed", error=str(e))
            if log_id:
                async with self.session_factory() as db:
                    result = await db.execute(select(CrawlLog).where(CrawlLog.id == log_id))
                    log = result.scalar_one()
                    log.status = "failed"
                    log.finished_at = datetime.now(timezone.utc)
                    log.error_count = len(error_log) + 1
                    log.error_log = [*error_log, {"phase": "engine", "error": str(e)}]
                    await db.commit()
            raise

    async def _crawl_sources(
        self,
        sources: Optional[list[str]],
        max_results: int,
        stats: dict,
        error_log: list[dict],
    ) -> list[CrawlResult]:
        all_results: list[CrawlResult] = []

        if sources:
            crawlers = []
            for name in sources:
                c = self.registry.get(name)
                if c:
                    crawlers.append((name, c))
        else:
            primary = []
            secondary = []
            for name, factory in self.registry._registry.items():
                if name in PRIMARY_SOURCES:
                    primary.append((name, factory()))
                else:
                    secondary.append((name, factory()))
            crawlers = primary + secondary

        for name, crawler in crawlers:
            try:
                per_source = max_results if name in PRIMARY_SOURCES else max(max_results // 3, 10)
                items = await crawler.crawl(max_results=per_source)
                stats[name] = {"count": len(items), "status": "success"}
                all_results.extend(items)
                logger.info("Crawler done", source=name, count=len(items))
            except Exception as e:
                stats[name] = {"count": 0, "status": "failed", "error": str(e)}
                error_log.append({"source": name, "error": str(e)})
                logger.error("Crawler failed", source=name, error=str(e))

        return all_results

    async def _deduplicate(self, items: list[CrawlResult]) -> list[dict[str, Any]]:
        seen_content: set[str] = set()
        seen_source_ids: dict[str, set[str]] = {}
        deduped: list[dict[str, Any]] = []

        for item in items:
            content_hash = self._compute_hash(item.title, item.summary or "")
            source_id = item.source_id or ""

            if content_hash in seen_content:
                continue
            if source_id and item.source in seen_source_ids:
                if source_id in seen_source_ids[item.source]:
                    continue
            if not content_hash:
                continue

            seen_content.add(content_hash)
            if source_id:
                seen_source_ids.setdefault(item.source, set()).add(source_id)

            deduped.append({
                **item.to_dict(),
                "content_hash": content_hash,
            })

        return deduped

    async def _analyze(self, items: list[dict[str, Any]]) -> list[dict[str, Any]]:
        classified = await self.analysis.classifier.classify_batch(items)
        scored = await self.analysis.scorer.score_batch(classified)
        deduped = await self.analysis.deduplicator.deduplicate(scored)
        tagged = await self.analysis.tag_generator.generate_tags_batch(deduped)
        logger.info("Pre-analysis complete", count=len(tagged))

        embedded = await self.analysis.embedder.embed_batch(tagged)

        if self.analysis.dynamic_classifier:
            embedded = await self.analysis._dynamic_classify(embedded)
            logger.info("Dynamic classification complete", count=len(embedded))

        sem = asyncio.Semaphore(SUMMARIZE_CONCURRENCY)
        total = len(embedded)
        done = 0

        async def _summarize_one(item: dict[str, Any]) -> dict[str, Any]:
            nonlocal done
            async with sem:
                result = await self.analysis.summarizer.summarize(item)
            done += 1
            if done % 10 == 0 or done == total:
                logger.info("AI summary progress", done=done, total=total)
            return result

        summarized = await asyncio.gather(*[_summarize_one(t) for t in embedded])
        return list(summarized)

    async def _store(self, items: list[dict[str, Any]], crawl_id: Any) -> int:
        saved = 0
        async with self.session_factory() as db:
            for item in items:
                try:
                    exists = await self._check_exists(db, item)
                    if exists:
                        continue

                    event = Event(
                        title=item["title"],
                        summary=(item.get("summary") or "")[:2000],
                        full_content=item.get("full_content") or "",
                        date=item.get("date"),
                        source=item["source"],
                        source_id=item.get("source_id"),
                        url=item.get("url"),
                        image_url=item.get("image_url"),
                        trunk=item.get("trunk", "text"),
                        category=item.get("category"),
                        subcategory=item.get("subcategory"),
                        open_source=item.get("open_source"),
                        country=item.get("country"),
                        architecture=item.get("architecture"),
                        core_techs=item.get("core_techs", []),
                        ai_summary=item.get("ai_summary"),
                        ai_insight=item.get("ai_insight"),
                        embedding=item.get("embedding"),
                        importance=Decimal(str(item.get("importance", 5.0))),
                        milestone_level=item.get("milestone_level", "C"),
                        tags=item.get("tags", []),
                        content_hash=item.get("content_hash"),
                        metadata_=item.get("metadata", {}),
                        crawl_id=crawl_id,
                    )
                    db.add(event)
                    saved += 1
                except Exception as e:
                    logger.error("Store item failed", title=item.get("title"), error=str(e))
                    await db.rollback()

            await db.commit()
        return saved

    async def _save_tree_snapshot(self, crawl_id: str, saved_count: int) -> None:
        try:
            from datetime import date, datetime, timezone
            from app.models.tree_snapshot import TreeSnapshot
            from app.services.tree_service import TreeService

            async with self.session_factory() as db:
                service = TreeService(db)
                tree = await service.get_layout(include_connections=True)
                snapshot = TreeSnapshot(
                    snapshot_date=date.today(),
                    nodes_data=[n.model_dump(mode="json") for n in tree.nodes],
                    connections_data=[c.model_dump(mode="json") for c in tree.connections],
                    stats={
                        "total_events": len(tree.nodes),
                        "crawl_id": crawl_id,
                        "saved_count": saved_count,
                        "timestamp": datetime.now(timezone.utc).isoformat(),
                    },
                )
                db.add(snapshot)
                await db.commit()
                logger.info("Tree snapshot saved", date=date.today().isoformat())
        except Exception:
            logger.exception("Failed to save tree snapshot")

    async def _broadcast_crawl_complete(
        self, crawl_id: str, saved_count: int, source_stats: dict
    ) -> None:
        try:
            from app.api.websocket.manager import ws_manager
            await ws_manager.broadcast("events", {
                "type": "crawl_completed",
                "crawl_id": crawl_id,
                "saved": saved_count,
                "source_stats": source_stats,
            })
        except Exception:
            logger.exception("Failed to broadcast crawl complete")

    async def _check_exists(self, db: AsyncSession, item: dict[str, Any]) -> bool:
        content_hash = item.get("content_hash")
        if content_hash:
            result = await db.execute(
                select(Event.id).where(Event.content_hash == content_hash).limit(1)
            )
            if result.scalar_one_or_none():
                return True

        source_id = item.get("source_id")
        source = item.get("source")
        if source_id and source:
            result = await db.execute(
                select(Event.id).where(
                    Event.source == source, Event.source_id == source_id
                ).limit(1)
            )
            if result.scalar_one_or_none():
                return True

        return False

    @staticmethod
    def _compute_hash(title: str, summary: str | None) -> str:
        text = f"{title}||{summary or ''}"
        return hashlib.sha256(text.encode()).hexdigest()