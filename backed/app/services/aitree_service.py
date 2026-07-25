"""canonical .aitree.json 服务。

维护 tree_state 表中"最新一行"作为前端渲染主数据源：
- get_aitree(): 投影 + 过滤，返回 {nodes, connections, trunks, generated_at}（前端 normalize 友好）
- export_aitree_file(): 返回完整 .aitree.json 文件（{kind, version, exported_at, generated_at, trunks, nodes, connections}）
- patch_aitree(): 不可变地在最新文件上"修补"——追加新节点 + 新枝干，写入新行

所有修改都生成新对象（deepcopy），不就地修改入参，符合不可变原则。
"""
from __future__ import annotations

import copy
import uuid
from datetime import date, datetime, timezone
from typing import Any, Optional

from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models.tree_state import TreeState
from app.schemas.tree import (
    AitreeConnectionSchema,
    AitreeNodeSchema,
    AitreeTreeResponse,
    AitreeTrunkCategorySchema,
    AitreeTrunkSchema,
)

import structlog

logger = structlog.get_logger()

AITREE_KIND = "ai-evolution-tree"
AITREE_VERSION = 2
AITREE_FORMAT = "dynamic"

_TRUNK_COLORS = {
    "text": "#4A90D9",
    "image": "#9B6FD4",
    "video": "#E8873A",
    "other": "#4CC97A",
}


def _empty_skeleton() -> dict[str, Any]:
    now = datetime.now(timezone.utc).isoformat()
    return {
        "kind": AITREE_KIND,
        "version": AITREE_VERSION,
        "format": AITREE_FORMAT,
        "exported_at": now,
        "generated_at": now,
        "trunks": [],
        "nodes": [],
        "connections": [],
    }


def _normalize_blob(blob: dict[str, Any]) -> dict[str, Any]:
    """兼容顶层或嵌套 tree.{...} 两种结构，统一返回顶层字段。"""
    if not isinstance(blob, dict):
        return _empty_skeleton()
    nested = blob.get("tree")
    if isinstance(nested, dict):
        merged = {**nested}
        for k in ("kind", "version", "format", "exported_at"):
            if k in blob and k not in merged:
                merged[k] = blob[k]
        return merged
    return blob


def _parse_dt(value: Optional[str]) -> Optional[datetime]:
    if not value:
        return None
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00"))
    except (ValueError, AttributeError):
        return None


def _count_tree(blob: dict[str, Any]) -> tuple[int, int, int]:
    nodes = blob.get("nodes") or []
    conns = blob.get("connections") or []
    trunks = blob.get("trunks") or []
    return len(nodes), len(conns), len(trunks)


class AitreeService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_current(self) -> Optional[TreeState]:
        result = await self.db.execute(
            select(TreeState).order_by(desc(TreeState.created_at)).limit(1)
        )
        return result.scalar_one_or_none()

    async def get_aitree(
        self,
        trunk_filter: Optional[str] = None,
        min_importance: float = 1.0,
        date_range: Optional[tuple[Optional[date], Optional[date]]] = None,
        limit: int = 500,
    ) -> AitreeTreeResponse:
        state = await self.get_current()
        if not state:
            return AitreeTreeResponse(nodes=[], connections=[], trunks=[], generated_at=None)

        blob = _normalize_blob(state.blob)
        raw_nodes: list[dict] = blob.get("nodes") or []
        raw_conns: list[dict] = blob.get("connections") or []
        raw_trunks: list[dict] = blob.get("trunks") or []

        kept: list[dict] = []
        for n in raw_nodes:
            if not isinstance(n, dict):
                continue
            if trunk_filter and n.get("trunk") != trunk_filter:
                continue
            try:
                imp = float(n.get("importance") or 0)
            except (TypeError, ValueError):
                imp = 0.0
            if imp < min_importance:
                continue
            if date_range:
                start, end = date_range
                nd = n.get("date")
                if start and nd and str(nd) < start.isoformat():
                    continue
                if end and nd and str(nd) > end.isoformat():
                    continue
            kept.append(n)

        if limit and len(kept) > limit:
            kept.sort(key=lambda n: float(n.get("importance") or 0), reverse=True)
            kept = kept[:limit]

        kept_ids = {str(n.get("id")) for n in kept if n.get("id") is not None}

        kept_conns = [
            c for c in raw_conns
            if isinstance(c, dict)
            and str(c.get("source_id")) in kept_ids
            and str(c.get("target_id")) in kept_ids
        ]

        # 重建 trunks：保留结构，仅过滤 eventIds 到存活节点
        filtered_trunks: list[dict] = []
        for t in raw_trunks:
            if not isinstance(t, dict):
                continue
            cats = []
            for c in t.get("categories") or []:
                if not isinstance(c, dict):
                    continue
                c2 = {**c}
                c2["eventIds"] = [eid for eid in (c.get("eventIds") or []) if str(eid) in kept_ids]
                cats.append(c2)
            t2 = {**t, "categories": cats}
            filtered_trunks.append(t2)

        generated_at = _parse_dt(blob.get("generated_at")) or state.created_at

        return AitreeTreeResponse(
            nodes=[AitreeNodeSchema(**n) for n in kept],
            connections=[AitreeConnectionSchema(**c) for c in kept_conns],
            trunks=[AitreeTrunkSchema(**t) for t in filtered_trunks],
            generated_at=generated_at,
            version=int(blob.get("version", AITREE_VERSION)),
        )

    async def export_aitree_file(self) -> dict[str, Any]:
        """返回完整 .aitree.json 文件结构（下载/导入用）。"""
        state = await self.get_current()
        if not state:
            return _empty_skeleton()
        blob = _normalize_blob(state.blob)
        now = datetime.now(timezone.utc).isoformat()
        return {
            "kind": blob.get("kind", AITREE_KIND),
            "version": int(blob.get("version", AITREE_VERSION)),
            "format": blob.get("format", AITREE_FORMAT),
            "exported_at": now,
            "generated_at": blob.get("generated_at", now),
            "trunks": blob.get("trunks") or [],
            "nodes": blob.get("nodes") or [],
            "connections": blob.get("connections") or [],
        }

    async def patch_aitree(
        self,
        new_nodes: list[dict[str, Any]],
        new_branches: Optional[list[dict[str, Any]]] = None,
        source: str = "weekly",
        crawl_log_id: Optional[uuid.UUID] = None,
        note: Optional[str] = None,
    ) -> TreeState:
        """在最新 .aitree.json 上不可变地追加新节点 + 新枝干，写入新 tree_state 行。"""
        state = await self.get_current()
        base = _normalize_blob(state.blob) if state else _empty_skeleton()
        blob = copy.deepcopy(base)

        blob.setdefault("nodes", [])
        blob.setdefault("connections", [])
        blob.setdefault("trunks", [])
        if not isinstance(blob.get("nodes"), list):
            blob["nodes"] = []
        if not isinstance(blob.get("connections"), list):
            blob["connections"] = []
        if not isinstance(blob.get("trunks"), list):
            blob["trunks"] = []

        existing_ids = {str(n.get("id")) for n in blob["nodes"] if isinstance(n, dict) and n.get("id")}

        # 1) 先创建新枝干（trunk / category）
        for branch in new_branches or []:
            kind = branch.get("kind")
            if kind == "trunk":
                tid = str(branch.get("id") or f"trunk-{uuid.uuid4().hex[:8]}")
                if not any(t.get("id") == tid for t in blob["trunks"]):
                    blob["trunks"].append({
                        "id": tid,
                        "name": branch.get("name", tid),
                        "color": branch.get("color", "#9CA3AF"),
                        "description": branch.get("description", ""),
                        "categories": [],
                    })
            elif kind == "category":
                trunk = _find_trunk(blob, branch.get("trunk_id"))
                if trunk is None:
                    # 找不到父主干则新建一个
                    trunk_id = str(branch.get("trunk_id") or f"trunk-{uuid.uuid4().hex[:8]}")
                    trunk = {
                        "id": trunk_id,
                        "name": branch.get("trunk_name", trunk_id),
                        "color": branch.get("trunk_color", "#9CA3AF"),
                        "description": "",
                        "categories": [],
                    }
                    blob["trunks"].append(trunk)
                cat_id = str(branch.get("id") or branch.get("category_id") or f"cat-{uuid.uuid4().hex[:8]}")
                if not any(c.get("id") == cat_id for c in trunk["categories"]):
                    trunk["categories"].append({
                        "id": cat_id,
                        "name": branch.get("name", cat_id),
                        "color": branch.get("color"),
                        "description": branch.get("description"),
                        "eventIds": [],
                    })

        # 2) 追加新节点，并放入对应 category.eventIds
        added: list[dict] = []
        for raw in new_nodes:
            if not isinstance(raw, dict):
                continue
            node = {**raw}
            nid = str(node.get("id") or f"node-{uuid.uuid4().hex[:12]}")
            node["id"] = nid
            if nid in existing_ids:
                continue
            node["is_new"] = bool(node.get("is_new", True))
            # 取出私有放置提示（不进 nodes[]）
            trunk_id_hint = node.pop("_trunk_id", None)
            cat_id_hint = node.pop("_category_id", None)
            blob["nodes"].append(node)
            existing_ids.add(nid)
            added.append(node)

            category = _resolve_category(blob, node, trunk_id_hint, cat_id_hint)
            if nid not in category["eventIds"]:
                category["eventIds"].append(nid)

        # 3) 可选软上限裁剪（淘汰最低重要度且非 S/A 级）
        cap = int(getattr(settings, "tree_soft_cap", 0) or 0)
        if cap and len(blob["nodes"]) > cap:
            blob = _prune_low_importance(blob, cap)

        # 4) 刷新时间戳
        now = datetime.now(timezone.utc)
        now_iso = now.isoformat()
        blob["exported_at"] = now_iso
        blob["generated_at"] = now_iso
        blob["version"] = int(blob.get("version", AITREE_VERSION))
        blob["format"] = blob.get("format", AITREE_FORMAT)
        blob["kind"] = blob.get("kind", AITREE_KIND)

        nodes_n, conns_n, trunks_n = _count_tree(blob)
        new_state = TreeState(
            blob=blob,
            version=blob["version"],
            kind=blob["kind"],
            format=blob.get("format"),
            generated_at=now,
            exported_at=now,
            node_count=nodes_n,
            connection_count=conns_n,
            trunk_count=trunks_n,
            source=source,
            crawl_log_id=crawl_log_id,
            note=note or f"patched: +{len(added)} nodes, +{len(new_branches or [])} branches",
        )
        self.db.add(new_state)
        await self.db.commit()
        await self.db.refresh(new_state)
        logger.info(
            "aitree.patched",
            source=source,
            added_nodes=len(added),
            added_branches=len(new_branches or []),
            total_nodes=nodes_n,
            total_trunks=trunks_n,
        )
        return new_state


def _find_trunk(blob: dict, trunk_id: Optional[str]) -> Optional[dict]:
    if not trunk_id:
        return None
    for t in blob.get("trunks") or []:
        if t.get("id") == trunk_id:
            return t
    return None


def _resolve_category(
    blob: dict,
    node: dict,
    trunk_id_hint: Optional[str],
    cat_id_hint: Optional[str],
) -> dict:
    """找到/创建节点应归属的 category（trunks[].categories[]）。"""
    trunks = blob.get("trunks") or []

    # 1) 显式提示
    if trunk_id_hint:
        t = _find_trunk(blob, trunk_id_hint)
        if t:
            for c in t["categories"]:
                if cat_id_hint and c.get("id") == cat_id_hint:
                    return c
            if cat_id_hint:
                cat = {"id": cat_id_hint, "name": cat_id_hint, "eventIds": []}
                t["categories"].append(cat)
                return cat

    # 2) 按 node.trunk / node.category 匹配现有 category
    node_trunk = node.get("trunk")
    node_cat = node.get("category") or node_trunk
    for t in trunks:
        for c in t.get("categories") or []:
            if c.get("id") == node_trunk or c.get("id") == node_cat or c.get("name") == node_cat:
                return c

    # 3) 兜底：放到第一个 trunk 下新建一个 category
    if not trunks:
        trunks.append({
            "id": "ai-models",
            "name": "AI 大模型",
            "color": _TRUNK_COLORS.get("text", "#4A90D9"),
            "description": "AI 大模型相关技术",
            "categories": [],
        })
    cat_id = node_cat or "misc"
    cat = {"id": cat_id, "name": cat_id, "eventIds": []}
    trunks[0]["categories"].append(cat)
    return cat


def _prune_low_importance(blob: dict, cap: int) -> dict:
    """淘汰最低重要度的 D 级节点（保留 S/A/B），使节点数 <= cap。不可变：返回新 blob。"""
    nodes = list(blob.get("nodes") or [])
    if len(nodes) <= cap:
        return blob
    keep = [n for n in nodes if n.get("milestone_level") in ("S", "A", "B")]
    pool = [n for n in nodes if n.get("milestone_level") not in ("S", "A", "B")]
    pool.sort(key=lambda n: float(n.get("importance") or 0))
    need = cap - len(keep)
    if need > 0:
        keep.extend(pool[-need:])
    keep_ids = {str(n.get("id")) for n in keep}
    new = copy.deepcopy(blob)
    new["nodes"] = keep
    for t in new.get("trunks") or []:
        for c in t.get("categories") or []:
            c["eventIds"] = [eid for eid in (c.get("eventIds") or []) if str(eid) in keep_ids]
    return new
