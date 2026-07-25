from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession

from app.api.websocket.manager import ws_manager

import structlog

logger = structlog.get_logger()


class NotificationService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def notify_new_events(self, events: list[dict[str, Any]]) -> None:
        logger.info("New events detected", count=len(events))
        await ws_manager.broadcast("events", {
            "type": "new_events",
            "count": len(events),
            "details": events[:5],
        })

    async def notify_error(self, source: str, error: str) -> None:
        logger.error("Crawl error", source=source, error=error)
        await ws_manager.broadcast("system", {
            "type": "error",
            "source": source,
            "error": error,
        })

    async def notify_new_branch(self, branch_name: str, trunk: str, trigger_title: str) -> None:
        logger.info("New branch created", branch_name=branch_name, trunk=trunk)
        await ws_manager.broadcast("events", {
            "type": "new_branch",
            "branch_name": branch_name,
            "trunk": trunk,
            "trigger_title": trigger_title,
        })