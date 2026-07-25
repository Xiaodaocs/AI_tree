import uuid
from decimal import Decimal
from typing import Any, Optional

from sqlalchemy import CheckConstraint, ForeignKey, Index, Numeric, String, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import BaseModel


class Connection(BaseModel):
    __tablename__ = "connections"

    source_event_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("events.id", ondelete="CASCADE"), nullable=False
    )
    target_event_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("events.id", ondelete="CASCADE"), nullable=False
    )

    relation_type: Mapped[str] = mapped_column(
        String(30),
        CheckConstraint(
            "relation_type IN ('tech_support', 'demand_driven', 'co_evolution', 'competition', 'derivation')",
            name="ck_connections_relation_type",
        ),
        nullable=False,
    )

    strength: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(3, 2),
        CheckConstraint("strength BETWEEN 0 AND 1", name="ck_connections_strength"),
        nullable=True,
    )
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    metadata_: Mapped[dict[str, Any]] = mapped_column("metadata", JSONB, default=dict)

    source_event: Mapped["Event"] = relationship(
        "Event", foreign_keys=[source_event_id], back_populates="outgoing_connections"
    )
    target_event: Mapped["Event"] = relationship(
        "Event", foreign_keys=[target_event_id], back_populates="incoming_connections"
    )

    __table_args__ = (
        UniqueConstraint("source_event_id", "target_event_id", name="unique_connection"),
        CheckConstraint(
            "source_event_id != target_event_id", name="no_self_connection"
        ),
        Index("idx_connections_source", "source_event_id"),
        Index("idx_connections_target", "target_event_id"),
        Index("idx_connections_type", "relation_type"),
    )