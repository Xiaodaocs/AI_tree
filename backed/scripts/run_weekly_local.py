"""本地一键运行周更全流程（爬虫 + AI 总结 + ≤10 新节点 + patch .aitree.json）。

用法（在 backed/ 目录下）：
    .venv\\Scripts\\python.exe scripts\\run_weekly_local.py
    .venv\\Scripts\\python.exe scripts\\run_weekly_local.py --max-new 5 --sources arxiv,hackernews

打印结构化报告，便于本地监督。不依赖 HTTP，直接调服务层。
"""
from __future__ import annotations

import argparse
import asyncio
import json
import sys
from pathlib import Path

# 确保能 import app（从 backed/ 根目录运行）
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))


def _box(title: str) -> str:
    line = "=" * 60
    return f"\n{line}\n{title}\n{line}"


async def main_async(max_new: int, sources: list[str] | None) -> int:
    from app.services.weekly_digest_service import WeeklyDigestService

    print(_box("AI Evolution 本地周更流程启动"))
    print(f"参数: max_new={max_new}, sources={sources or '全部'}")

    service = WeeklyDigestService()
    try:
        result = await service.run(
            max_new_nodes=max_new,
            crawl_type="manual",
            sources=sources,
        )
    except Exception as e:
        print(f"\n❌ 流程失败: {e}", file=sys.stderr)
        import traceback
        traceback.print_exc()
        return 1

    print(_box("流程完成报告"))
    print(f"状态: {result.get('status')}")
    print(f"crawl_id: {result.get('crawl_id')}")
    print(f"耗时: {result.get('duration_seconds')}s")
    print(f"选中新增节点: {result.get('selected')} (上限 {max_new})")
    print(f"tree_state_id: {result.get('tree_state_id')}")
    print(f"当前 .aitree.json 总节点: {result.get('total_nodes')}  主干: {result.get('total_trunks')}")

    nodes = result.get("new_nodes") or []
    if nodes:
        print(_box("新增节点详情"))
        for i, n in enumerate(nodes, 1):
            print(f"  [{i}] {n.get('title')}  | {n.get('trunk')} | "
                  f"重要度={n.get('importance')} {n.get('milestone_level')}")
            summ = (n.get("ai_summary") or "").strip()
            if summ:
                print(f"      → {summ[:120]}")

    branches = result.get("new_branches") or []
    if branches:
        print(_box("新增枝干"))
        for b in branches:
            print(f"  - {b.get('kind')}: {b.get('name')} (trunk={b.get('trunk_id')}, id={b.get('id')})")

    print(_box("下一步"))
    print("  · 查看监控面板: http://localhost:8000/api/v1/admin/monitor")
    print("  · 下载 .aitree.json: http://localhost:8000/api/v1/tree/aitree.json")
    print("  · 启动前端: cd ../frontend && npm run dev")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="本地一键运行周更全流程")
    parser.add_argument("--max-new", type=int, default=10, help="本周新增节点上限（默认 10）")
    parser.add_argument("--sources", type=str, default=None,
                        help="逗号分隔的数据源（如 arxiv,hackernews）；不传则全部")
    args = parser.parse_args()

    sources = [s.strip() for s in args.sources.split(",")] if args.sources else None
    return asyncio.run(main_async(args.max_new, sources))


if __name__ == "__main__":
    raise SystemExit(main())
