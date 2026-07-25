from typing import Any, Optional
from uuid import UUID

from sqlalchemy import and_, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.connection import Connection

import structlog

logger = structlog.get_logger()


class ConnectionService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def list_connections(
        self,
        relation_type: Optional[str] = None,
        page: int = 1,
        page_size: int = 50,
    ) -> dict[str, Any]:
        conditions = []
        if relation_type:
            conditions.append(Connection.relation_type == relation_type)

        where_clause = and_(*conditions) if conditions else True

        total = await self.db.scalar(
            select(func.count(Connection.id)).where(where_clause)
        )

        query = (
            select(Connection)
            .where(where_clause)
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        result = await self.db.execute(query)
        items = result.scalars().all()

        return {"items": items, "total": total or 0}

    async def get_by_event(self, event_id: UUID) -> list[Connection]:
        result = await self.db.execute(
            select(Connection).where(
                or_(
                    Connection.source_event_id == event_id,
                    Connection.target_event_id == event_id,
                )
            )
        )
        return result.scalars().all()

    async def create(
        self,
        source_event_id: UUID,
        target_event_id: UUID,
        relation_type: str,
        strength: Optional[float] = None,
        description: Optional[str] = None,
        metadata: dict | None = None,
    ) -> Connection:
        existing = await self.db.execute(
            select(Connection).where(
                and_(
                    Connection.source_event_id == source_event_id,
                    Connection.target_event_id == target_event_id,
                )
            )
        )
        if existing.scalar_one_or_none():
            return existing

        conn = Connection(
            source_event_id=source_event_id,
            target_event_id=target_event_id,
            relation_type=relation_type,
            strength=strength,
            description=description,
            metadata_=metadata or {},
        )
        self.db.add(conn)
        await self.db.flush()
        await self.db.refresh(conn)
        return conn