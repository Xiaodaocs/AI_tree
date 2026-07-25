import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import Float, String, Text, Integer, UniqueConstraint, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from pgvector.sqlalchemy import Vector

from app.models.base import BaseModel


class DynamicCategory(BaseModel):
    __tablename__ = "dynamic_categories"

    trunk: Mapped[str] = mapped_column(String(20), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    label: Mapped[str] = mapped_column(String(200), nullable=False)
    centroid: Mapped[list[float]] = mapped_column(Vector(1536), nullable=False)
    sample_count: Mapped[int] = mapped_column(Integer, default=1)
    level: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    parent_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("dynamic_categories.id"), nullable=True
    )
    color: Mapped[str] = mapped_column(String(7), default="#9CA3AF")
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    parent: Mapped[Optional["DynamicCategory"]] = relationship(
        "DynamicCategory", remote_side="DynamicCategory.id", back_populates="children"
    )
    children: Mapped[list["DynamicCategory"]] = relationship(
        "DynamicCategory", back_populates="parent"
    )

    __table_args__ = (
        UniqueConstraint("trunk", "name", "parent_id", name="uq_dynamic_categories_trunk_name_parent"),
    )