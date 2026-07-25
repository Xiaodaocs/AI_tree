import uuid
from datetime import date, datetime
from decimal import Decimal
from typing import Any, Optional

from sqlalchemy import CheckConstraint, Date, ForeignKey, Index, Numeric, String, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import ARRAY, JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from pgvector.sqlalchemy import Vector

from app.models.base import BaseModel


class Event(BaseModel):
    __tablename__ = "events"

    title: Mapped[str] = mapped_column(Text, nullable=False)
    summary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    full_content: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    date: Mapped[date] = mapped_column(Date, nullable=False)
    source: Mapped[str] = mapped_column(String(100), nullable=False)
    source_id: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    image_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    trunk: Mapped[str] = mapped_column(
        String(20),
        CheckConstraint(
            "trunk IN ('text', 'image', 'video', 'other')",
            name="ck_events_trunk",
        ),
        nullable=False,
    )
    category: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    subcategory: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)

    open_source: Mapped[Optional[str]] = mapped_column(
        String(10),
        CheckConstraint(
            "open_source IN ('closed', 'open', 'semi')",
            name="ck_events_open_source",
        ),
        nullable=True,
    )
    country: Mapped[Optional[str]] = mapped_column(
        String(20),
        CheckConstraint(
            "country IN ('us', 'china', 'europe', 'japan', 'other')",
            name="ck_events_country",
        ),
        nullable=True,
    )
    architecture: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    core_techs: Mapped[list[str]] = mapped_column(ARRAY(Text), default=list)

    ai_summary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    ai_insight: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    importance: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(4, 2),
        CheckConstraint("importance BETWEEN 1 AND 10", name="ck_events_importance"),
        nullable=True,
    )
    milestone_level: Mapped[Optional[str]] = mapped_column(
        String(1),
        CheckConstraint(
            "milestone_level IN ('S', 'A', 'B', 'C', 'D')",
            name="ck_events_milestone",
        ),
        nullable=True,
    )

    embedding: Mapped[Optional[list[float]]] = mapped_column(Vector(1536), nullable=True)
    tags: Mapped[list[str]] = mapped_column(ARRAY(Text), default=list)

    metadata_: Mapped[dict[str, Any]] = mapped_column("metadata", JSONB, default=dict)

    position_x: Mapped[Optional[Decimal]] = mapped_column(Numeric(8, 4), nullable=True)
    position_y: Mapped[Optional[Decimal]] = mapped_column(Numeric(8, 4), nullable=True)
    position_z: Mapped[Optional[Decimal]] = mapped_column(Numeric(8, 4), nullable=True)
    node_size: Mapped[Optional[Decimal]] = mapped_column(Numeric(4, 2), nullable=True)
    node_shape: Mapped[str] = mapped_column(String(20), default="sphere")

    content_hash: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)

    crawl_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("crawl_logs.id"), nullable=True
    )

    crawl_log: Mapped[Optional["CrawlLog"]] = relationship(
        "CrawlLog", back_populates="events", foreign_keys=[crawl_id]
    )

    outgoing_connections: Mapped[list["Connection"]] = relationship(
        "Connection", back_populates="source_event", foreign_keys="Connection.source_event_id"
    )
    incoming_connections: Mapped[list["Connection"]] = relationship(
        "Connection", back_populates="target_event", foreign_keys="Connection.target_event_id"
    )

    __table_args__ = (
        UniqueConstraint("source", "source_id", name="unique_source_id"),
        UniqueConstraint("content_hash", name="unique_content_hash"),
        Index("idx_events_trunk", "trunk"),
        Index("idx_events_date", "date"),
        Index("idx_events_importance", "importance"),
        Index("idx_events_category", "category"),
        Index("idx_events_source", "source"),
        Index("idx_events_open_source", "open_source"),
        Index("idx_events_country", "country"),
        Index("idx_events_architecture", "architecture"),
        Index("idx_events_trunk_date", "trunk", "date"),
        Index("idx_events_date_trunk", "date", "trunk"),
    )