import uuid
from datetime import datetime
from decimal import Decimal
from typing import Any, Optional

from sqlalchemy import CheckConstraint, DateTime, Index, Integer, Numeric, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import BaseModel


class CrawlLog(BaseModel):
    __tablename__ = "crawl_logs"

    crawl_type: Mapped[str] = mapped_column(
        String(20),
        CheckConstraint(
            "crawl_type IN ('weekly', 'daily', 'manual')",
            name="ck_crawl_logs_crawl_type",
        ),
        nullable=False,
    )

    started_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=datetime.now
    )
    finished_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    status: Mapped[str] = mapped_column(
        String(20),
        CheckConstraint(
            "status IN ('running', 'success', 'failed', 'partial')",
            name="ck_crawl_logs_status",
        ),
        default="running",
    )

    total_crawled: Mapped[int] = mapped_column(Integer, default=0)
    after_dedup: Mapped[int] = mapped_column(Integer, default=0)
    analyzed_count: Mapped[int] = mapped_column(Integer, default=0)
    saved_count: Mapped[int] = mapped_column(Integer, default=0)
    error_count: Mapped[int] = mapped_column(Integer, default=0)

    source_stats: Mapped[dict[str, Any]] = mapped_column(JSONB, default=dict)
    error_log: Mapped[list[dict]] = mapped_column(JSONB, default=list)

    worker_id: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    duration_seconds: Mapped[Optional[Decimal]] = mapped_column(Numeric(8, 2), nullable=True)

    events: Mapped[list["Event"]] = relationship(
        "Event", back_populates="crawl_log", foreign_keys="Event.crawl_id"
    )
    tree_snapshots: Mapped[list["TreeSnapshot"]] = relationship(
        "TreeSnapshot", back_populates="crawl_log"
    )

    __table_args__ = (
        Index("idx_crawl_logs_date", "started_at"),
        Index("idx_crawl_logs_status", "status"),
    )