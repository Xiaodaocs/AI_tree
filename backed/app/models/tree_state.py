"""当前 .aitree.json 的快照模型。

每次周更 / 手动修补后插入新行；最新一行为当前 canonical .aitree.json。
前端通过 GET /api/v1/tree 读取最新行的投影；GET /api/v1/tree/aitree.json 读取完整文件。
"""
import uuid
from datetime import datetime
from typing import Any, Optional

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import BaseModel


class TreeState(BaseModel):
    __tablename__ = "tree_state"

    blob: Mapped[dict[str, Any]] = mapped_column(JSONB, nullable=False)
    version: Mapped[int] = mapped_column(Integer, nullable=False, default=2)
    kind: Mapped[str] = mapped_column(String(50), nullable=False, default="ai-evolution-tree")
    format: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)

    generated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    exported_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    node_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    connection_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    trunk_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    source: Mapped[str] = mapped_column(
        String(20),
        CheckConstraint(
            "source IN ('seed', 'weekly', 'manual')",
            name="ck_tree_state_source",
        ),
        nullable=False,
        default="seed",
    )
    crawl_log_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("crawl_logs.id", ondelete="SET NULL"), nullable=True
    )
    note: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
