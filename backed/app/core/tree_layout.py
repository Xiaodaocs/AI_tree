import math
import uuid
from typing import Any

ROOT_NAMESPACE = uuid.UUID("6ba7b810-9dad-11d1-80b4-00c04fd430c8")

TRUNK_TOPOLOGY: dict[str, dict[str, Any]] = {
    "text": {
        "color": "#3B82F6",
        "label": "文本",
        "angle": math.radians(0),
        "series": [
            {"name": "gpt_series", "label": "GPT 系列", "color": "#10A37F"},
            {"name": "claude_series", "label": "Claude 系列", "color": "#D97706"},
            {"name": "gemini_series", "label": "Gemini 系列", "color": "#4285F4"},
            {"name": "llama_series", "label": "LLaMA 系列", "color": "#0668E1"},
            {"name": "china_llm", "label": "国内大模型", "color": "#DE2910"},
            {"name": "mistral_series", "label": "Mistral 系列", "color": "#F7941D"},
            {"name": "grok_series", "label": "Grok 系列", "color": "#1DA1F2"},
            {"name": "command_series", "label": "Command 系列", "color": "#39594D"},
            {"name": "other_text", "label": "其他文本模型", "color": "#9CA3AF"},
        ],
    },
    "image": {
        "color": "#8B5CF6",
        "label": "图片",
        "angle": math.radians(90),
        "series": [
            {"name": "image_gen", "label": "图像生成", "color": "#EC4899"},
            {"name": "image_edit", "label": "图像编辑/理解", "color": "#6366F1"},
            {"name": "image_enhance", "label": "图像超分/修复", "color": "#14B8A6"},
            {"name": "3d_gen", "label": "3D 生成", "color": "#F59E0B"},
        ],
    },
    "video": {
        "color": "#F97316",
        "label": "视频",
        "angle": math.radians(180),
        "series": [
            {"name": "text_to_video", "label": "文生视频", "color": "#EF4444"},
            {"name": "video_edit", "label": "视频编辑/理解", "color": "#8B5CF6"},
            {"name": "motion", "label": "动态/动画", "color": "#06B6D4"},
        ],
    },
    "other": {
        "color": "#10B981",
        "label": "其他",
        "angle": math.radians(270),
        "series": [
            {"name": "code", "label": "代码/编程", "color": "#22C55E"},
            {"name": "reasoning", "label": "数学/推理", "color": "#A855F7"},
            {"name": "audio", "label": "语音/音频", "color": "#F97316"},
            {"name": "music", "label": "音乐生成", "color": "#EAB308"},
            {"name": "unified_multimodal", "label": "多模态统一", "color": "#3B82F6"},
            {"name": "domain_specific", "label": "科学/垂直领域", "color": "#06B6D4"},
        ],
    },
}

LAYOUT_PARAMS = {
    "root_y": 0.0,
    "trunk_start_y": 5.0,
    "trunk_end_y": 65.0,
    "trunk_spread_radius": 15.0,
    "series_length": 25.0,
    "series_spread": 8.0,
    "event_radius": 6.0,
    "event_spiral_turns": 2.0,
    "trunk_tube_radius": 2.0,
    "branch_tube_radius": 1.2,
    "series_tube_radius": 0.8,
}


def _make_virtual_id(*parts: str) -> uuid.UUID:
    return uuid.uuid5(ROOT_NAMESPACE, "/".join(parts))


def _cylindrical_to_cartesian(r: float, theta: float, y: float) -> list[float]:
    return [r * math.cos(theta), y, r * math.sin(theta)]


def compute_tree_layout(
    events_by_trunk: dict[str, list[Any]],
    events_by_series: dict[str, dict[str, list[Any]]] | None = None,
    dynamic_categories: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    params = LAYOUT_PARAMS

    trunk_topology = {
        trunk: dict(cfg) for trunk, cfg in TRUNK_TOPOLOGY.items()
    }
    for trunk in trunk_topology:
        trunk_topology[trunk]["series"] = list(trunk_topology[trunk]["series"])

    if dynamic_categories:
        for dc in dynamic_categories:
            dc_trunk = dc["trunk"]
            dc_name = dc["name"]
            dc_label = dc.get("label", dc_name)
            dc_color = dc.get("color", "#9CA3AF")
            dc_level = dc.get("level", 1)
            dc_parent_id = dc.get("parent_id")
            dc_parent_name = dc.get("parent_name")
            if dc_trunk in trunk_topology:
                if dc_level == 1:
                    existing_names = {s["name"] for s in trunk_topology[dc_trunk]["series"]}
                    if dc_name not in existing_names:
                        trunk_topology[dc_trunk]["series"].append({
                            "name": dc_name,
                            "label": dc_label,
                            "color": dc_color,
                            "dynamic": True,
                            "children": [],
                        })
                elif dc_parent_name:
                    for series in trunk_topology[dc_trunk]["series"]:
                        if series["name"] == dc_parent_name:
                            series.setdefault("children", [])
                            if dc_name not in [c["name"] for c in series["children"]]:
                                series["children"].append({
                                    "name": dc_name,
                                    "label": dc_label,
                                    "color": dc_color,
                                    "dynamic": True,
                                    "level": dc_level,
                                })
                            break

    nodes: list[dict[str, Any]] = []
    connections: list[dict[str, Any]] = []
    trunk_paths: list[dict[str, Any]] = []

    root_id = _make_virtual_id("root")
    root_y = params["root_y"]
    nodes.append({
        "id": root_id,
        "node_type": "root",
        "title": "AI Evolution",
        "position": [0.0, root_y, 0.0],
        "size": 4.0,
        "color": "#FFFFFF",
        "glow_color": "#FFFFFF",
        "shape": "octahedron",
        "importance": 10.0,
        "milestone_level": "S",
        "trunk": "",
        "category": "",
        "level": 0,
        "parent_node_id": None,
        "child_count": len(trunk_topology),
    })

    trunk_branch_point_y = params["trunk_start_y"]

    for trunk_name, trunk_cfg in trunk_topology.items():
        trunk_events = events_by_trunk.get(trunk_name, [])
        trunk_series_events = (
            events_by_series.get(trunk_name, {}) if events_by_series else {}
        )

        trunk_id = _make_virtual_id("trunk", trunk_name)
        trunk_angle = trunk_cfg["angle"]
        trunk_spread = params["trunk_spread_radius"]
        trunk_end_y = params["trunk_end_y"]

        trunk_branch_pos = _cylindrical_to_cartesian(
            trunk_spread, trunk_angle, trunk_branch_point_y
        )
        trunk_top_pos = _cylindrical_to_cartesian(
            trunk_spread * 0.3, trunk_angle, trunk_end_y
        )

        nodes.append({
            "id": trunk_id,
            "node_type": "trunk",
            "title": trunk_cfg["label"],
            "position": trunk_branch_pos,
            "size": 3.0,
            "color": trunk_cfg["color"],
            "glow_color": trunk_cfg["color"],
            "shape": "sphere",
            "importance": 9.0,
            "milestone_level": "S",
            "trunk": trunk_name,
            "category": trunk_name,
            "level": 1,
            "parent_node_id": root_id,
            "child_count": len(trunk_cfg["series"]),
        })

        connections.append({
            "id": _make_virtual_id("conn", "root", trunk_name),
            "source_event_id": root_id,
            "target_event_id": trunk_id,
            "relation_type": "derivation",
            "strength": 0.9,
            "color": trunk_cfg["color"],
        })

        trunk_paths.append({
            "trunk": trunk_name,
            "color": trunk_cfg["color"],
            "curve_points": [
                [0.0, root_y, 0.0],
                trunk_branch_pos,
                trunk_top_pos,
            ],
            "base_radius": params["trunk_tube_radius"],
            "top_radius": params["branch_tube_radius"],
            "height": trunk_end_y - root_y,
        })

        series_count = len(trunk_cfg["series"])
        series_length = params["series_length"]
        series_spread = params["series_spread"]

        for si, series_cfg in enumerate(trunk_cfg["series"]):
            series_name = series_cfg["name"]
            series_events = trunk_series_events.get(series_name, [])

            t = (si + 0.5) / max(series_count, 1)
            series_y = trunk_branch_point_y + t * (trunk_end_y - trunk_branch_point_y)

            series_angle = trunk_angle + (t - 0.5) * math.radians(50)

            series_start = _cylindrical_to_cartesian(
                trunk_spread + series_spread * 0.3,
                series_angle,
                series_y,
            )
            series_end = _cylindrical_to_cartesian(
                trunk_spread + series_length,
                series_angle,
                series_y + series_spread * 0.5,
            )

            series_id = _make_virtual_id("series", trunk_name, series_name)
            series_children = len(series_cfg.get("children", []))
            series_event_count = len(series_events)
            series_child_count = series_children + series_event_count

            nodes.append({
                "id": series_id,
                "node_type": "series",
                "title": series_cfg["label"],
                "position": series_end,
                "size": 2.0,
                "color": series_cfg["color"],
                "glow_color": series_cfg["color"],
                "shape": "sphere",
                "importance": 7.0,
                "milestone_level": "A",
                "trunk": trunk_name,
                "category": series_name,
                "level": 2,
                "parent_node_id": trunk_id,
                "child_count": series_child_count,
            })

            connections.append({
                "id": _make_virtual_id("conn", "trunk", trunk_name, series_name),
                "source_event_id": trunk_id,
                "target_event_id": series_id,
                "relation_type": "derivation",
                "strength": 0.7,
                "color": series_cfg["color"],
            })

            trunk_paths.append({
                "trunk": f"{trunk_name}/{series_name}",
                "color": series_cfg["color"],
                "curve_points": [series_start, series_end],
                "base_radius": params["branch_tube_radius"],
                "top_radius": params["series_tube_radius"],
                "height": 0,
            })

            parent_series_id = series_id
            child_series_list = series_cfg.get("children", [])
            for ci, child_cfg in enumerate(child_series_list):
                child_name = child_cfg["name"]
                child_level = child_cfg.get("level", 3)
                child_id = _make_virtual_id("series", trunk_name, series_name, child_name)

                child_angle = series_angle + (ci - (len(child_series_list) - 1) / 2) * math.radians(15)
                child_pos = _cylindrical_to_cartesian(
                    trunk_spread + series_length + series_spread * 0.5,
                    child_angle,
                    series_y + series_spread * 1.0,
                )

                nodes.append({
                    "id": child_id,
                    "node_type": "series",
                    "title": child_cfg.get("label", child_name),
                    "position": child_pos,
                    "size": 1.5,
                    "color": child_cfg["color"],
                    "glow_color": child_cfg["color"],
                    "shape": "sphere",
                    "importance": 6.0,
                    "milestone_level": "B",
                    "trunk": trunk_name,
                    "category": child_name,
                    "level": child_level,
                    "parent_node_id": parent_series_id,
                    "child_count": 0,
                })

                connections.append({
                    "id": _make_virtual_id("conn", "series", trunk_name, series_name, child_name),
                    "source_event_id": parent_series_id,
                    "target_event_id": child_id,
                    "relation_type": "derivation",
                    "strength": 0.6,
                    "color": child_cfg["color"],
                })

                trunk_paths.append({
                    "trunk": f"{trunk_name}/{series_name}/{child_name}",
                    "color": child_cfg["color"],
                    "curve_points": [series_end, child_pos],
                    "base_radius": params["series_tube_radius"],
                    "top_radius": params["series_tube_radius"] * 0.6,
                    "height": 0,
                })

            event_count = len(series_events)
            event_radius = params["event_radius"]
            spiral_turns = params["event_spiral_turns"]

            for ei, event in enumerate(series_events):
                if event_count <= 1:
                    phi = 0.0
                    r = event_radius * 0.5
                    frac = 0.5
                else:
                    frac = ei / (event_count - 1) if event_count > 1 else 0.0
                    phi = series_angle + frac * 2 * math.pi * spiral_turns
                    r = event_radius * (0.3 + 0.7 * frac)

                event_pos = [
                    series_end[0] + r * math.cos(phi),
                    series_end[1] + (frac - 0.5) * event_radius * 0.8,
                    series_end[2] + r * math.sin(phi),
                ]

                # 不可变：不再修改 ORM 对象的 position/node_size（只读查询不应触发写库）。
                # 前端布局由前端自行计算，后端 position 仅供兼容旧接口。
                event_size = max(0.8, 1.5 * (float(event.importance or 5.0) / 10.0))

                event_level = 3
                event_parent = series_id

                nodes.append({
                    "id": event.id,
                    "node_type": "event",
                    "title": getattr(event, "title", ""),
                    "position": event_pos,
                    "size": event_size,
                    "color": series_cfg["color"],
                    "glow_color": series_cfg["color"],
                    "importance": float(event.importance or 5.0),
                    "milestone_level": getattr(event, "milestone_level", "C") or "C",
                    "trunk": trunk_name,
                    "category": getattr(event, "category", series_name) or series_name,
                    "level": event_level,
                    "parent_node_id": event_parent,
                    "child_count": 0,
                })

                connections.append({
                    "id": _make_virtual_id("conn", "series", trunk_name, series_name, str(ei)),
                    "source_event_id": series_id,
                    "target_event_id": event.id,
                    "relation_type": "derivation",
                    "strength": 0.5,
                    "color": series_cfg["color"],
                })

    return {
        "nodes": nodes,
        "connections": connections,
        "trunk_paths": trunk_paths,
    }