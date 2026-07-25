from __future__ import annotations

from datetime import datetime
from typing import Any, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


# ──────────────────────────────────────────────────────────────
# .aitree.json（v2 dynamic）派生的树响应 -- 前端渲染主数据源
# ──────────────────────────────────────────────────────────────


class AitreeNodeSchema(BaseModel):
    model_config = ConfigDict(extra="allow")

    id: str
    title: str = ""
    summary: str = ""
    date: Optional[str] = None
    source: Optional[str] = None
    source_url: Optional[str] = None
    url: Optional[str] = None
    trunk: str = "other"
    category: str = ""
    subcategory: Optional[str] = None
    open_source: str = "closed"
    country: str = "other"
    architecture: str = ""
    core_techs: list[str] = []
    importance: float = 5.0
    sentiment: Optional[float] = None
    milestone_level: str = "C"
    position: list[float] = [0.0, 0.0, 0.0]
    size: float = 1.0
    color: str = ""
    shape: str = "sphere"
    glow_color: str = ""
    is_new: bool = False
    company: Optional[str] = None
    version: Optional[str] = None
    related_count: int = 0
    tags: list[str] = []
    taxonomy_concepts: list[str] = []
    metadata: dict[str, Any] = {}


class AitreeConnectionSchema(BaseModel):
    model_config = ConfigDict(extra="allow")

    id: str
    source_id: str
    target_id: str
    relation_type: str = "derivation"
    strength: float = 0.5
    description: Optional[str] = None
    color: Optional[str] = None
    line_style: Optional[str] = None
    has_arrow: bool = True


class AitreeTrunkCategorySchema(BaseModel):
    model_config = ConfigDict(extra="allow")

    id: str
    name: str
    color: Optional[str] = None
    description: Optional[str] = None
    eventIds: list[str] = []


class AitreeTrunkSchema(BaseModel):
    model_config = ConfigDict(extra="allow")

    id: str
    name: str
    color: str = ""
    description: str = ""
    categories: list[AitreeTrunkCategorySchema] = []


class AitreeTreeResponse(BaseModel):
    nodes: list[AitreeNodeSchema]
    connections: list[AitreeConnectionSchema]
    trunks: list[AitreeTrunkSchema] = []
    generated_at: Optional[datetime] = None
    version: int = 2


# ──────────────────────────────────────────────────────────────
# 旧版 TreeResponse（events 表 + 后端布局，保留给 snapshot 等兼容路径）
# ──────────────────────────────────────────────────────────────


class TreeNodeSchema(BaseModel):
    id: UUID
    node_type: str = "event"
    position: list[float]
    size: float
    color: str
    glow_color: str = ""
    shape: str = "sphere"
    opacity: float = 1.0
    is_new: bool = False
    pulse_intensity: float = 0.0
    title: str
    trunk: str = ""
    category: str = ""
    importance: float = 5.0
    milestone_level: str = "C"
    related_count: int = 0
    level: int = 0
    parent_node_id: Optional[UUID] = None
    child_count: int = 0


class TrunkPathSchema(BaseModel):
    trunk: str
    color: str
    curve_points: list[list[float]]
    base_radius: float
    top_radius: float
    height: float


class ConnectionInTree(BaseModel):
    id: UUID
    source_event_id: UUID
    target_event_id: UUID
    relation_type: str
    strength: float = 0.5
    color: str = "#60A5FA"
    line_style: str = "solid"
    has_arrow: bool = True


class TreeResponse(BaseModel):
    nodes: list[TreeNodeSchema]
    connections: list[ConnectionInTree]
    trunk_paths: list[TrunkPathSchema]
    generated_at: datetime
    version: int = 1


class BranchCreationLogSchema(BaseModel):
    id: UUID
    branch_id: UUID
    branch_name: str
    branch_label: str
    trunk: str
    level: int
    parent_branch_id: Optional[UUID] = None
    parent_branch_name: Optional[str] = None
    trigger_title: str
    is_read: bool = False
    created_at: datetime


class NewBranchesResponse(BaseModel):
    new_branches: list[BranchCreationLogSchema]
    unread_count: int
    total_count: int