from datetime import date, datetime, timezone
from typing import Any, Optional

from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.tree_layout import (
    TRUNK_TOPOLOGY,
    compute_tree_layout,
)
from app.models.connection import Connection
from app.models.event import Event
from app.models.tree_snapshot import TreeSnapshot
from app.models.dynamic_category import DynamicCategory
from app.models.branch_creation_log import BranchCreationLog
from app.schemas.tree import (
    ConnectionInTree,
    TreeNodeSchema,
    TreeResponse,
    TrunkPathSchema,
    BranchCreationLogSchema,
    NewBranchesResponse,
)

import structlog

logger = structlog.get_logger()


class TreeService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_layout(
        self,
        trunk_filter: Optional[str] = None,
        min_importance: float = 1.0,
        date_range: Optional[tuple] = None,
        limit: int = 500,
        include_connections: bool = True,
    ) -> TreeResponse:
        conditions = []
        if min_importance > 1.0:
            conditions.append(Event.importance >= min_importance)
        if date_range:
            start, end = date_range
            if start:
                conditions.append(Event.date >= start)
            if end:
                conditions.append(Event.date <= end)

        where_clause = and_(*conditions) if conditions else True

        trunks_to_query = [trunk_filter] if trunk_filter else list(TRUNK_TOPOLOGY.keys())

        events_by_trunk: dict[str, list[Event]] = {}
        events_by_series: dict[str, dict[str, list[Event]]] = {}

        for trunk_name in trunks_to_query:
            trunk_conditions = [where_clause, Event.trunk == trunk_name]
            query = (
                select(Event)
                .where(and_(*trunk_conditions))
                .order_by(Event.date.asc())
                .limit(limit)
            )
            result = await self.db.execute(query)
            events = result.scalars().all()
            events_by_trunk[trunk_name] = list(events)

            series_map: dict[str, list[Event]] = {}
            for event in events:
                cat = event.category or "other_text"
                series_map.setdefault(cat, []).append(event)
            events_by_series[trunk_name] = series_map

        dynamic_query = select(DynamicCategory)
        dynamic_result = await self.db.execute(dynamic_query)
        dynamic_cats = dynamic_result.scalars().all()
        dynamic_cat_list = [
            {
                "trunk": dc.trunk,
                "name": dc.name,
                "label": dc.label,
                "color": dc.color,
                "level": dc.level,
                "parent_id": str(dc.parent_id) if dc.parent_id else None,
                "parent_name": dc.parent.name if dc.parent else None,
            }
            for dc in dynamic_cats
        ]

        layout = compute_tree_layout(events_by_trunk, events_by_series, dynamic_cat_list)

        nodes = []
        for nd in layout["nodes"]:
            nodes.append(TreeNodeSchema(
                id=nd["id"],
                node_type=nd.get("node_type", "event"),
                position=nd["position"],
                size=nd["size"],
                color=nd["color"],
                glow_color=nd.get("glow_color", nd["color"]),
                shape=nd.get("shape", "sphere"),
                title=nd["title"],
                trunk=nd.get("trunk", ""),
                category=nd.get("category", ""),
                importance=nd.get("importance", 5.0),
                milestone_level=nd.get("milestone_level", "C"),
                level=nd.get("level", 0),
                parent_node_id=nd.get("parent_node_id"),
                child_count=nd.get("child_count", 0),
            ))

        connections = []
        seen_conn = set()
        for conn in layout["connections"]:
            key = (conn["source_event_id"], conn["target_event_id"])
            if key in seen_conn:
                continue
            seen_conn.add(key)
            connections.append(ConnectionInTree(
                id=conn["id"],
                source_event_id=conn["source_event_id"],
                target_event_id=conn["target_event_id"],
                relation_type=conn.get("relation_type", "derivation"),
                strength=conn.get("strength", 0.5),
                color=conn.get("color", "#60A5FA"),
            ))

        if include_connections:
            event_ids = {
                nd["id"] for nd in layout["nodes"]
                if nd.get("node_type") == "event"
            }
            if event_ids:
                db_conn_query = select(Connection).where(
                    and_(
                        Connection.source_event_id.in_(event_ids),
                        Connection.target_event_id.in_(event_ids),
                    )
                )
                db_result = await self.db.execute(db_conn_query)
                db_connections = db_result.scalars().all()
                for c in db_connections:
                    key = (c.source_event_id, c.target_event_id)
                    if key in seen_conn:
                        continue
                    seen_conn.add(key)
                    connections.append(ConnectionInTree(
                        id=c.id,
                        source_event_id=c.source_event_id,
                        target_event_id=c.target_event_id,
                        relation_type=c.relation_type,
                        strength=float(c.strength or 0.5),
                    ))

        trunk_paths = []
        for tp in layout["trunk_paths"]:
            trunk_paths.append(TrunkPathSchema(
                trunk=tp["trunk"],
                color=tp["color"],
                curve_points=tp["curve_points"],
                base_radius=tp["base_radius"],
                top_radius=tp["top_radius"],
                height=tp["height"],
            ))

        return TreeResponse(
            nodes=nodes,
            connections=connections,
            trunk_paths=trunk_paths,
            generated_at=datetime.now(timezone.utc),
        )

    async def get_stats(self) -> dict[str, Any]:
        total = await self.db.scalar(select(func.count(Event.id)))

        trunk_counts = {}
        for trunk in ["text", "image", "video", "other"]:
            count = await self.db.scalar(
                select(func.count(Event.id)).where(Event.trunk == trunk)
            )
            trunk_counts[trunk] = count or 0

        connection_count = await self.db.scalar(select(func.count(Connection.id)))

        return {
            "total_events": total or 0,
            "trunk_counts": trunk_counts,
            "total_connections": connection_count or 0,
        }

    async def get_snapshot(self, snapshot_date: date) -> Optional[TreeResponse]:
        result = await self.db.execute(
            select(TreeSnapshot).where(TreeSnapshot.snapshot_date == snapshot_date)
        )
        snapshot = result.scalar_one_or_none()
        if not snapshot:
            return None

        return TreeResponse(
            nodes=[TreeNodeSchema(**n) for n in snapshot.nodes_data.get("nodes", [])],
            connections=[
                ConnectionInTree(**c)
                for c in snapshot.nodes_data.get("connections", [])
            ],
            trunk_paths=[
                TrunkPathSchema(**p)
                for p in snapshot.nodes_data.get("trunk_paths", [])
            ],
            generated_at=snapshot.created_at,
        )

    async def get_new_branches(self, unread_only: bool = True) -> NewBranchesResponse:
        from datetime import datetime, timezone

        conditions = [BranchCreationLog.is_read == False] if unread_only else []
        query = select(BranchCreationLog).order_by(BranchCreationLog.created_at.desc())
        if conditions:
            query = query.where(and_(*conditions))
        result = await self.db.execute(query)
        logs = result.scalars().all()

        total = await self.db.scalar(
            select(func.count(BranchCreationLog.id))
        )

        unread = sum(1 for log in logs if not log.is_read) if unread_only else \
                await self.db.scalar(
                    select(func.count(BranchCreationLog.id)).where(
                        BranchCreationLog.is_read == False
                    )
                ) or 0

        return NewBranchesResponse(
            new_branches=[
                BranchCreationLogSchema(
                    id=log.id,
                    branch_id=log.branch_id,
                    branch_name=log.branch_name,
                    branch_label=log.branch_label,
                    trunk=log.trunk,
                    level=log.level,
                    parent_branch_id=log.parent_branch_id,
                    parent_branch_name=log.parent_branch_name,
                    trigger_title=log.trigger_title,
                    is_read=log.is_read,
                    created_at=log.created_at,
                )
                for log in logs
            ],
            unread_count=unread,
            total_count=total or 0,
        )

    async def mark_branch_as_read(self, log_id) -> Optional[BranchCreationLogSchema]:
        from datetime import datetime, timezone

        result = await self.db.execute(
            select(BranchCreationLog).where(BranchCreationLog.id == log_id)
        )
        log = result.scalar_one_or_none()
        if not log:
            return None

        log.is_read = True
        log.read_at = datetime.now(timezone.utc)
        await self.db.commit()
        await self.db.refresh(log)

        return BranchCreationLogSchema(
            id=log.id,
            branch_id=log.branch_id,
            branch_name=log.branch_name,
            branch_label=log.branch_label,
            trunk=log.trunk,
            level=log.level,
            parent_branch_id=log.parent_branch_id,
            parent_branch_name=log.parent_branch_name,
            trigger_title=log.trigger_title,
            is_read=log.is_read,
            created_at=log.created_at,
        )

    async def mark_all_branches_read(self) -> None:
        from datetime import datetime, timezone
        from sqlalchemy import update

        now = datetime.now(timezone.utc)
        await self.db.execute(
            update(BranchCreationLog)
            .where(BranchCreationLog.is_read == False)
            .values(is_read=True, read_at=now)
        )
        await self.db.commit()

    async def recalculate_layout(self) -> None:
        logger.info("Starting layout recalculation...")
        await self.db.commit()