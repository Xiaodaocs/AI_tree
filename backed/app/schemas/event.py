from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal
from typing import Any, Optional
from uuid import UUID

from pydantic import BaseModel, Field


class EventBase(BaseModel):
    title: str
    summary: Optional[str] = None
    date: date
    source: str = Field(max_length=100)
    source_id: Optional[str] = Field(default=None, max_length=500)
    url: Optional[str] = None
    image_url: Optional[str] = None

    trunk: str = Field(max_length=20)
    category: Optional[str] = Field(default=None, max_length=100)
    subcategory: Optional[str] = Field(default=None, max_length=100)

    open_source: Optional[str] = Field(default=None, max_length=10)
    country: Optional[str] = Field(default=None, max_length=20)
    architecture: Optional[str] = Field(default=None, max_length=50)
    core_techs: list[str] = Field(default_factory=list)

    ai_summary: Optional[str] = None
    ai_insight: Optional[str] = None

    importance: Optional[Decimal] = Field(default=None, ge=1, le=10)
    milestone_level: Optional[str] = Field(default=None, max_length=1)

    tags: list[str] = Field(default_factory=list)
    metadata: dict[str, Any] = Field(default_factory=dict, alias="metadata_")


class EventCreate(EventBase):
    content_hash: Optional[str] = Field(default=None, max_length=64)


class EventUpdate(BaseModel):
    title: Optional[str] = None
    summary: Optional[str] = None
    trunk: Optional[str] = None
    category: Optional[str] = None
    subcategory: Optional[str] = None
    open_source: Optional[str] = None
    country: Optional[str] = None
    architecture: Optional[str] = None
    core_techs: Optional[list[str]] = None
    ai_summary: Optional[str] = None
    ai_insight: Optional[str] = None
    importance: Optional[Decimal] = None
    milestone_level: Optional[str] = None
    tags: Optional[list[str]] = None
    metadata: Optional[dict[str, Any]] = None


class EventSchema(EventBase):
    id: UUID
    embedding: Optional[list[float]] = None
    content_hash: Optional[str] = None

    position_x: Optional[Decimal] = None
    position_y: Optional[Decimal] = None
    position_z: Optional[Decimal] = None
    node_size: Optional[Decimal] = None
    node_shape: str = "sphere"

    crawl_id: Optional[UUID] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class EventDetailResponse(BaseModel):
    event: EventSchema
    related_events: list[dict[str, Any]] = Field(default_factory=list)