"""周更 AI 总结服务（每周五 00:00 由 APScheduler 触发，也可手动/本地一键调用）。

流程：
  1. 复用 CrawlEngine 跑全量爬虫 + 分析（分类/评分/总结）+ 存 events
  2. 从本次 crawl 的新事件里按重要度选 top ≤ WEEKLY_MAX_NEW_NODES
  3. 把选中事件转为 .aitree.json 节点（is_new=true）
  4. BranchResolver：LLM 判断每个节点归属--已有模态分支 or 新子分支（新行业）
  5. AitreeService.patch_aitree 不可变地合入 canonical .aitree.json
  6. WS 推送 tree_updated，前端 invalidate

设计原则：不可变、失败可降级（LLM 不可用时按模态分支兜底放置）。
"""
from __future__ import annotations

import json
import re
import uuid
from datetime import datetime, timezone
from typing import Any, Optional

import structlog
from openai import AsyncOpenAI
from sqlalchemy import select

from app.config import settings
from app.crawlers.engine import CrawlEngine
from app.database import async_session_factory
from app.models.event import Event
from app.services.aitree_service import AitreeService, _normalize_blob

logger = structlog.get_logger()

_MILESTONE_ORDER = {"S": 0, "A": 1, "B": 2, "C": 3, "D": 4}
_MODALITIES = {"text", "image", "video", "other"}


def _slugify(name: str) -> str:
    s = re.sub(r"[^\w一-龥]+", "-", str(name).strip().lower())
    return s.strip("-") or "misc"


def _shape_for(milestone: Optional[str]) -> str:
    if milestone in ("S", "A"):
        return "diamond"
    if milestone == "B":
        return "sphere"
    return "sphere"


class WeeklyDigestService:
    def __init__(self, session_factory=async_session_factory):
        self.session_factory = session_factory
        self._llm_client: Optional[AsyncOpenAI] = None

    def _get_llm(self) -> Optional[AsyncOpenAI]:
        if not settings.llm_api_key:
            return None
        if self._llm_client is None:
            self._llm_client = AsyncOpenAI(
                api_key=settings.llm_api_key, base_url=settings.llm_base_url
            )
        return self._llm_client

    async def run(
        self,
        max_new_nodes: Optional[int] = None,
        crawl_type: str = "weekly",
        sources: Optional[list[str]] = None,
    ) -> dict[str, Any]:
        started = datetime.now(timezone.utc)
        max_new = max_new_nodes or settings.weekly_max_new_nodes

        # 1. 爬虫 + 分析 + 存储（复用现有引擎）
        engine = CrawlEngine(self.session_factory)
        crawl_result = await engine.run(sources=sources, max_results=200, crawl_type=crawl_type)
        crawl_id = crawl_result.get("crawl_id")
        logger.info("weekly.crawl_done", crawl_id=crawl_id, result=crawl_result)

        # 2. 选 top ≤ max_new 新事件
        selected = await self._select_top_new(crawl_id, max_new)
        logger.info("weekly.selected", count=len(selected), max=max_new)

        if not selected:
            await self._broadcast_tree_updated()
            return {
                "status": "success",
                "crawl_id": crawl_id,
                "selected": 0,
                "new_nodes": [],
                "new_branches": [],
                "duration_seconds": (datetime.now(timezone.utc) - started).total_seconds(),
                "message": "本周无新增重点事件",
            }

        # 3. 事件 -> .aitree.json 节点
        new_nodes = [self._event_to_node(e) for e in selected]

        # 4. 枝干解析（LLM 判断新分支；失败按模态兜底）
        existing_tree = await self._load_current_tree()
        new_nodes, new_branches = await self._resolve_branches(new_nodes, existing_tree)

        # 5. 不可变 patch 进 canonical .aitree.json
        crawl_log_uuid = None
        if crawl_id:
            try:
                crawl_log_uuid = uuid.UUID(str(crawl_id))
            except (ValueError, AttributeError):
                crawl_log_uuid = None

        async with self.session_factory() as db:
            service = AitreeService(db)
            state = await service.patch_aitree(
                new_nodes=new_nodes,
                new_branches=new_branches,
                source="weekly",
                crawl_log_id=crawl_log_uuid,
                note=f"weekly digest: +{len(new_nodes)} nodes",
            )

        # 6. 通知前端
        await self._broadcast_tree_updated()

        return {
            "status": "success",
            "crawl_id": crawl_id,
            "selected": len(selected),
            "new_nodes": [
                {"id": n.get("id"), "title": n.get("title"), "trunk": n.get("trunk"),
                 "importance": n.get("importance"), "milestone_level": n.get("milestone_level"),
                 "ai_summary": (n.get("metadata") or {}).get("ai_insight") or n.get("summary")}
                for n in new_nodes
            ],
            "new_branches": new_branches,
            "tree_state_id": str(state.id),
            "total_nodes": state.node_count,
            "total_trunks": state.trunk_count,
            "duration_seconds": round((datetime.now(timezone.utc) - started).total_seconds(), 2),
        }

    async def _select_top_new(self, crawl_id: Optional[str], limit: int) -> list[Event]:
        if not crawl_id:
            return []
        try:
            cid = uuid.UUID(str(crawl_id))
        except (ValueError, AttributeError):
            return []
        async with self.session_factory() as db:
            result = await db.execute(
                select(Event)
                .where(Event.crawl_id == cid)
                .order_by(Event.importance.desc(), Event.date.desc())
                .limit(limit)
            )
            events = list(result.scalars().all())
        # 二次排序：里程碑等级优先
        events.sort(key=lambda e: (_MILESTONE_ORDER.get(e.milestone_level or "C", 4), -(float(e.importance or 0))))
        return events

    @staticmethod
    def _event_to_node(e: Event) -> dict[str, Any]:
        return {
            "id": f"evt-{e.id}",
            "title": e.title or "",
            "summary": (e.ai_summary or e.summary or "")[:500],
            "date": e.date.isoformat() if e.date else datetime.now(timezone.utc).date().isoformat(),
            "source": e.source or "weekly",
            "source_url": e.url,
            "url": e.url,
            "trunk": e.trunk or "other",
            "category": e.category or e.trunk or "other",
            "subcategory": e.subcategory,
            "open_source": e.open_source or "closed",
            "country": e.country or "other",
            "architecture": e.architecture or "",
            "core_techs": list(e.core_techs or []),
            "importance": float(e.importance or 5.0),
            "sentiment": 0.0,
            "milestone_level": e.milestone_level or "C",
            "shape": _shape_for(e.milestone_level),
            "is_new": True,
            "company": e.subcategory or e.category,
            "version": None,
            "related_count": 0,
            "tags": list(e.tags or []),
            "taxonomy_concepts": list(e.tags or []),
            "metadata": {
                "crawl_id": str(e.crawl_id) if e.crawl_id else None,
                "ai_insight": e.ai_insight,
                "source": "weekly_digest",
            },
        }

    async def _load_current_tree(self) -> dict[str, Any]:
        async with self.session_factory() as db:
            service = AitreeService(db)
            state = await service.get_current()
        if not state:
            return {"trunks": [], "nodes": []}
        return _normalize_blob(state.blob)

    async def _resolve_branches(
        self, new_nodes: list[dict], existing_tree: dict
    ) -> tuple[list[dict], list[dict]]:
        """LLM 判断每个新节点的归属分支；失败则按模态兜底。返回（带放置提示的节点，新枝干列表）。"""
        trunks = existing_tree.get("trunks") or []
        existing_cats: list[dict] = []  # {trunk_id, category_id, name, modality}
        for t in trunks:
            for c in (t.get("categories") or []):
                existing_cats.append({
                    "trunk_id": t.get("id"),
                    "category_id": c.get("id"),
                    "name": c.get("name"),
                })

        # 兜底：按模态放置（找到含该模态 category 的 trunk）
        def fallback_placement(node: dict) -> tuple[Optional[str], Optional[str]]:
            modality = node.get("trunk")
            for t in trunks:
                for c in (t.get("categories") or []):
                    if c.get("id") == modality or c.get("name") == modality:
                        return t.get("id"), c.get("id")
            return None, None

        new_branches: list[dict] = []
        placements = await self._llm_resolve(new_nodes, existing_cats)

        for node, placement in zip(new_nodes, placements):
            modality = node.get("trunk", "other")
            if not placement:
                tid, cid = fallback_placement(node)
                node["_trunk_id"] = tid
                node["_category_id"] = cid
                continue

            branch_name = placement.get("branch_name") or node.get("category") or modality
            action = placement.get("action", "existing")
            tid, cid = None, None

            # 在含该模态 category 的 trunk 下找匹配
            target_trunk = None
            for t in trunks:
                if any(c.get("id") == modality or c.get("name") == modality for c in (t.get("categories") or [])):
                    target_trunk = t
                    break
            if target_trunk is None and trunks:
                target_trunk = trunks[0]
            if target_trunk is None:
                continue

            tid = target_trunk.get("id")
            # 已有同名/同 id category？
            matched_cid = None
            for c in (target_trunk.get("categories") or []):
                if c.get("id") == _slugify(branch_name) or c.get("name") == branch_name:
                    matched_cid = c.get("id")
                    break
            if matched_cid:
                cid = matched_cid
            elif action == "new_category" and branch_name and branch_name not in _MODALITIES:
                # 新子分支
                slug = _slugify(branch_name)
                new_branches.append({
                    "kind": "category",
                    "trunk_id": tid,
                    "id": slug,
                    "name": branch_name,
                })
                cid = slug
            else:
                # 放到模态 category
                for c in (target_trunk.get("categories") or []):
                    if c.get("id") == modality or c.get("name") == modality:
                        cid = c.get("id")
                        break

            node["_trunk_id"] = tid
            node["_category_id"] = cid

        # 去重 new_branches（同一 slug 可能多次出现）
        seen = set()
        deduped = []
        for b in new_branches:
            key = (b.get("trunk_id"), b.get("id"))
            if key in seen:
                continue
            seen.add(key)
            deduped.append(b)
        return new_nodes, deduped

    async def _llm_resolve(
        self, new_nodes: list[dict], existing_cats: list[dict]
    ) -> list[Optional[dict]]:
        """一次 LLM 调用为所有新节点决定分支归属。失败返回 [None]*n。"""
        client = self._get_llm()
        if not client or not new_nodes:
            return [None] * len(new_nodes)

        existing_names = sorted({c["name"] for c in existing_cats if c.get("name")})
        events_payload = [
            {"id": n.get("id"), "title": n.get("title"), "summary": (n.get("summary") or "")[:200],
             "trunk": n.get("trunk"), "category": n.get("category")}
            for n in new_nodes
        ]
        prompt = (
            "你是 AI 技术树的分类员。下面有若干本周新增的 AI 进展，以及树上已有的分支名。\n"
            "为每个事件决定归属：优先放入已有分支；只有当事件代表一个**独立的新子行业**（现有分支覆盖不了）时，才创建新分支。\n"
            f"已有分支：{existing_names}\n\n"
            f"待分类事件：\n{json.dumps(events_payload, ensure_ascii=False)}\n\n"
            "仅返回 JSON 数组，每个元素："
            '{"id":"事件id","action":"existing|new_category","branch_name":"分支名（中文）"}。'
            "不要输出任何多余文字。"
        )
        try:
            resp = await client.chat.completions.create(
                model=settings.llm_model,
                messages=[{"role": "user", "content": prompt}],
                temperature=0.2,
                max_tokens=800,
            )
            content = resp.choices[0].message.content or ""
            match = re.search(r"\[[\s\S]*\]", content)
            if not match:
                return [None] * len(new_nodes)
            arr = json.loads(match.group())
            by_id = {item.get("id"): item for item in arr if isinstance(item, dict)}
            return [by_id.get(n.get("id")) for n in new_nodes]
        except Exception as e:
            logger.warning("weekly.llm_resolve_failed", error=str(e))
            return [None] * len(new_nodes)

    async def _broadcast_tree_updated(self) -> None:
        try:
            from app.api.websocket.manager import ws_manager
            await ws_manager.broadcast("events", {"type": "tree_updated", "message": "weekly digest done"})
        except Exception:
            logger.debug("weekly.broadcast_skipped")
