"""GET /api/v1/filters/options -- 五维筛选器可选值。

trunk / open_source / country 返回标准枚举；architecture / core_techs 从当前
canonical .aitree.json 的节点动态派生（按频次取 top）。前端有静态兜底，失败不阻塞。
"""
from collections import Counter
from typing import Any

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db
from app.schemas.api import ApiResponse
from app.services.aitree_service import AitreeService, _normalize_blob

router = APIRouter()

_TRUNKS = [
    {"value": "text", "label": "文本", "emoji": "📝", "color": "#4A90D9"},
    {"value": "image", "label": "图片", "emoji": "🎨", "color": "#9B6FD4"},
    {"value": "video", "label": "视频", "emoji": "🎬", "color": "#E8873A"},
    {"value": "other", "label": "其他", "emoji": "🔧", "color": "#4CC97A"},
]
_OPEN_SOURCES = [
    {"value": "closed", "label": "闭源", "color": "#EF4444"},
    {"value": "open", "label": "开源", "color": "#22C55E"},
    {"value": "semi", "label": "半开源", "color": "#F59E0B"},
]
_COUNTRIES = [
    {"value": "us", "label": "美国", "color": "#3B82F6"},
    {"value": "china", "label": "中国", "color": "#EF4444"},
    {"value": "europe", "label": "欧洲", "color": "#8B5CF6"},
    {"value": "japan", "label": "日本", "color": "#EC4899"},
    {"value": "other", "label": "其他", "color": "#64748B"},
]
_ARCH_COLOR = "#64748B"
_TECH_COLOR = "#0EA5E9"
_MAX_DYNAMIC = 24


@router.get("/options", response_model=ApiResponse)
async def get_filter_options(db: AsyncSession = Depends(get_db)):
    service = AitreeService(db)
    state = await service.get_current()
    nodes: list[dict[str, Any]] = []
    if state:
        nodes = _normalize_blob(state.blob).get("nodes") or []

    arch_counter: Counter[str] = Counter()
    tech_counter: Counter[str] = Counter()
    for n in nodes:
        if not isinstance(n, dict):
            continue
        a = n.get("architecture")
        if isinstance(a, str) and a.strip() and a != "other":
            arch_counter[a.strip()] += 1
        for t in n.get("core_techs") or []:
            if isinstance(t, str) and t.strip():
                tech_counter[t.strip()] += 1

    architecture = [
        {"value": v, "label": v, "color": _ARCH_COLOR}
        for v, _ in arch_counter.most_common(_MAX_DYNAMIC)
    ]
    core_techs = [
        {"value": v, "label": v, "color": _TECH_COLOR}
        for v, _ in tech_counter.most_common(_MAX_DYNAMIC)
    ]

    data = {
        "trunk": _TRUNKS,
        "open_source": _OPEN_SOURCES,
        "country": _COUNTRIES,
        "architecture": architecture,
        "core_techs": core_techs,
    }
    return ApiResponse(success=True, data=data)
