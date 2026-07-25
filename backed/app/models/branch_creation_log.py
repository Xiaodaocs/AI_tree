import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import String, Text, Integer, Boolean, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import BaseModel


class BranchCreationLog(BaseModel):
    __tablename__ = "branch_creation_logs"

    branch_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), nullable=False, index=True
    )
    branch_name: Mapped[str] = mapped_column(String(100), nullable=False)
    branch_label: Mapped[str] = mapped_column(String(200), nullable=False)
    trunk: Mapped[str] = mapped_column(String(20), nullable=False, index=True)
    level: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    parent_branch_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), nullable=True
    )
    parent_branch_name: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    trigger_title: Mapped[str] = mapped_column(String(500), nullable=False)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    read_at: Mapped[Optional[datetime]] = mapped_column(nullable=True)