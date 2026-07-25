import uuid
from datetime import date
from typing import Any, Optional

from sqlalchemy import Date, ForeignKey, Index
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import BaseModel


class TreeSnapshot(BaseModel):
    __tablename__ = "tree_snapshots"

    snapshot_date: Mapped[date] = mapped_column(Date, nullable=False, unique=True)

    nodes_data: Mapped[dict[str, Any]] = mapped_column(JSONB, nullable=False)
    connections_data: Mapped[dict[str, Any]] = mapped_column(JSONB, nullable=False)

    stats: Mapped[dict[str, Any]] = mapped_column(JSONB, default=dict)

    crawl_log_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("crawl_logs.id"), nullable=True
    )

    crawl_log: Mapped[Optional["CrawlLog"]] = relationship(
        "CrawlLog", back_populates="tree_snapshots"
    )

    __table_args__ = (
        Index("idx_snapshots_date", "snapshot_date"),
    )