from datetime import date
from typing import Any, Optional
from uuid import UUID

from sqlalchemy import and_, func, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.event import Event
from app.schemas.event import EventCreate, EventUpdate

import structlog

logger = structlog.get_logger()


class EventService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def list_events(
        self,
        trunk: Optional[str] = None,
        category: Optional[str] = None,
        min_importance: float = 1.0,
        start_date: Optional[date] = None,
        end_date: Optional[date] = None,
        sort_by: str = "date",
        sort_order: str = "desc",
        page: int = 1,
        page_size: int = 50,
    ) -> dict[str, Any]:
        conditions = []

        if trunk:
            conditions.append(Event.trunk == trunk)
        if category:
            conditions.append(Event.category == category)
        if start_date:
            conditions.append(Event.date >= start_date)
        if end_date:
            conditions.append(Event.date <= end_date)
        if min_importance > 1.0:
            conditions.append(Event.importance >= min_importance)

        where_clause = and_(*conditions) if conditions else True

        sort_col = getattr(Event, sort_by, Event.date)
        if sort_order == "asc":
            sort_col = sort_col.asc()
        else:
            sort_col = sort_col.desc()

        total_query = select(func.count(Event.id)).where(where_clause)
        total = await self.db.scalar(total_query)

        query = (
            select(Event)
            .where(where_clause)
            .order_by(sort_col)
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        result = await self.db.execute(query)
        items = result.scalars().all()

        return {
            "items": items,
            "total": total or 0,
        }

    async def get_by_id(self, event_id: UUID) -> Optional[Event]:
        result = await self.db.execute(
            select(Event).where(Event.id == event_id)
        )
        return result.scalar_one_or_none()

    async def search(
        self,
        query: str,
        trunk: Optional[str] = None,
        page: int = 1,
        page_size: int = 20,
    ) -> dict[str, Any]:
        conditions = [
            text(
                "to_tsvector('english', coalesce(title, '') || ' ' || coalesce(summary, '')) "
                "@@ plainto_tsquery('english', :query)"
            )
        ]

        if trunk:
            conditions.append(Event.trunk == trunk)

        where_clause = and_(*conditions) if len(conditions) > 1 else conditions[0]

        total_query = select(func.count(Event.id)).where(where_clause).params(query=query)
        total = await self.db.scalar(total_query)

        items_query = (
            select(Event).where(where_clause).params(query=query)
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        result = await self.db.execute(items_query)
        items = result.scalars().all()

        return {"items": items, "total": total or 0}

    async def get_related_events(self, event_id: UUID) -> list[dict]:
        event = await self.get_by_id(event_id)
        if not event:
            return []

        related = (
            select(Event)
            .where(
                and_(
                    Event.id != event_id,
                    Event.trunk == event.trunk,
                    Event.date >= event.date,
                )
            )
            .order_by(Event.date.asc())
            .limit(10)
        )
        result = await self.db.execute(related)
        return [{"id": str(e.id), "title": e.title, "date": str(e.date)}
                for e in result.scalars().all()]

    async def create(self, data: EventCreate) -> Event:
        event = Event(**data.model_dump())
        self.db.add(event)
        await self.db.flush()
        await self.db.refresh(event)
        return event

    async def update(self, event_id: UUID, data: EventUpdate) -> Optional[Event]:
        event = await self.get_by_id(event_id)
        if not event:
            return None
        for key, value in data.model_dump(exclude_unset=True).items():
            setattr(event, key, value)
        await self.db.flush()
        await self.db.refresh(event)
        return event

    async def delete(self, event_id: UUID) -> bool:
        event = await self.get_by_id(event_id)
        if not event:
            return False
        await self.db.delete(event)
        await self.db.flush()
        return True

    async def get_by_content_hash(self, content_hash: str) -> Optional[Event]:
        result = await self.db.execute(
            select(Event).where(Event.content_hash == content_hash)
        )
        return result.scalar_one_or_none()

    async def get_by_source_id(self, source: str, source_id: str) -> Optional[Event]:
        result = await self.db.execute(
            select(Event).where(
                and_(Event.source == source, Event.source_id == source_id)
            )
        )
        return result.scalar_one_or_none()

    async def bulk_create(self, events: list[EventCreate]) -> list[Event]:
        db_events = []
        for data in events:
            existing = None
            if data.content_hash:
                existing = await self.get_by_content_hash(data.content_hash)
            if not existing and data.source_id:
                existing = await self.get_by_source_id(data.source, data.source_id)

            if existing:
                continue

            event = Event(**data.model_dump())
            self.db.add(event)
            db_events.append(event)

        await self.db.flush()
        for e in db_events:
            await self.db.refresh(e)
        return db_events