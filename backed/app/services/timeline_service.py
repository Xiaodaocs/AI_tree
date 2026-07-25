from datetime import date
from typing import Any, Optional

from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.event import Event

import structlog

logger = structlog.get_logger()


class TimelineService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_timeline(
        self,
        trunk: Optional[str] = None,
        start_date: Optional[date] = None,
        end_date: Optional[date] = None,
    ) -> list[dict[str, Any]]:
        conditions = []
        if trunk:
            conditions.append(Event.trunk == trunk)
        if start_date:
            conditions.append(Event.date >= start_date)
        if end_date:
            conditions.append(Event.date <= end_date)

        where_clause = and_(*conditions) if conditions else True

        query = select(Event).where(where_clause).order_by(Event.date.asc())
        result = await self.db.execute(query)
        events = result.scalars().all()

        groups: dict[str, list[dict]] = {}
        for event in events:
            month_key = event.date.strftime("%Y-%m")
            if month_key not in groups:
                groups[month_key] = []
            groups[month_key].append({
                "id": str(event.id),
                "title": event.title,
                "date": event.date.isoformat(),
                "trunk": event.trunk,
                "category": event.category,
                "importance": float(event.importance or 0),
                "milestone_level": event.milestone_level,
            })

        return [
            {"period": key, "events": sorted(evts, key=lambda e: e["date"])}
            for key, evts in sorted(groups.items())
        ]