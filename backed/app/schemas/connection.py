from __future__ import annotations

from datetime import datetime
from decimal import Decimal
from typing import Any, Optional
from uuid import UUID

from pydantic import BaseModel, Field


class ConnectionBase(BaseModel):
    source_event_id: UUID
    target_event_id: UUID
    relation_type: str = Field(max_length=30)
    strength: Optional[Decimal] = Field(default=None, ge=0, le=1)
    description: Optional[str] = None


class ConnectionCreate(ConnectionBase):
    metadata: dict[str, Any] = Field(default_factory=dict)


class ConnectionSchema(ConnectionBase):
    id: UUID
    metadata: dict[str, Any] = Field(default_factory=dict)
    created_at: datetime

    model_config = {"from_attributes": True}