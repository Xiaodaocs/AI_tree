"""把一份 .aitree.json 导入 tree_state 表作为初始 canonical 数据。

用法（在 backed/ 目录下）：
    .venv\\Scripts\\python.exe scripts\\seed_tree_state.py ../ai-tree-3d-v2.aitree.json

幂等：若 tree_state 已有 seed 行，则跳过（除非 --force）。
"""
from __future__ import annotations

import argparse
import asyncio
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

from sqlalchemy import select

from app.database import async_session_factory
from app.models.tree_state import TreeState


def _count_tree(blob: dict) -> tuple[int, int, int]:
    tree = blob.get("tree", blob)
    nodes = tree.get("nodes") or blob.get("nodes") or []
    conns = tree.get("connections") or blob.get("connections") or []
    trunks = tree.get("trunks") or blob.get("trunks") or []
    return len(nodes), len(conns), len(trunks)


async def seed(path: Path, force: bool) -> None:
    raw = path.read_text(encoding="utf-8")
    blob = json.loads(raw)

    nodes, conns, trunks = _count_tree(blob)
    generated_at = blob.get("generated_at") or (blob.get("tree") or {}).get("generated_at")
    exported_at = blob.get("exported_at")

    async with async_session_factory() as session:
        existing = await session.scalar(
            select(TreeState).where(TreeState.source == "seed").limit(1)
        )
        if existing and not force:
            print(f"⏭  tree_state 已存在 seed 行（id={existing.id}），跳过。如需覆盖请加 --force。")
            return
        if existing and force:
            await session.delete(existing)
            await session.flush()

        state = TreeState(
            blob=blob,
            version=int(blob.get("version", 2)),
            kind=blob.get("kind", "ai-evolution-tree"),
            format=blob.get("format"),
            generated_at=datetime.fromisoformat(generated_at) if generated_at else None,
            exported_at=datetime.fromisoformat(exported_at) if exported_at else None,
            node_count=nodes,
            connection_count=conns,
            trunk_count=trunks,
            source="seed",
            note=f"seeded from {path.name}",
        )
        session.add(state)
        await session.commit()
        print(
            f"✅ 已导入 seed .aitree.json：nodes={nodes} connections={conns} trunks={trunks} id={state.id}"
        )


def main() -> int:
    parser = argparse.ArgumentParser(description="导入 .aitree.json 到 tree_state")
    parser.add_argument("path", nargs="?", default="../ai-tree-3d-v2.aitree.json",
                        help=".aitree.json 文件路径（默认 ../ai-tree-3d-v2.aitree.json）")
    parser.add_argument("--force", action="store_true", help="覆盖已有 seed 行")
    args = parser.parse_args()

    path = Path(args.path)
    if not path.is_absolute():
        path = Path(__file__).resolve().parent.parent / path
    if not path.exists():
        print(f"❌ 文件不存在：{path}", file=sys.stderr)
        return 1

    asyncio.run(seed(path, args.force))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
