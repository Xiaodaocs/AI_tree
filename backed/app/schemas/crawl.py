from __future__ import annotations

from datetime import datetime
from decimal import Decimal
from typing import Any, Optional
from uuid import UUID

from pydantic import BaseModel, Field


class CrawlTriggerRequest(BaseModel):
    crawl_type: str = Field(default="manual", pattern="^(weekly|daily|manual)$")
    data_sources: Optional[list[str]] = None


class CrawlLogSchema(BaseModel):
    id: UUID
    crawl_type: str
    started_at: datetime
    finished_at: Optional[datetime] = None
    status: str = "running"
    total_crawled: int = 0
    after_dedup: int = 0
    analyzed_count: int = 0
    saved_count: int = 0
    error_count: int = 0
    source_stats: dict[str, Any] = Field(default_factory=dict)
    error_log: list[dict[str, Any]] = Field(default_factory=list)
    worker_id: Optional[str] = None
    duration_seconds: Optional[Decimal] = None

    model_config = {"from_attributes": True}