"""GET /api/v1/admin/monitor -- 本地监督面板（HTML）。

展示：当前 canonical .aitree.json 状态、最近一次爬虫日志、本次新增重点节点、DB 总量。
开发模式开放；生产需 ?key=<MONITOR_TOKEN>。5 秒自动刷新。
"""
from __future__ import annotations

from datetime import datetime, timezone
from html import escape
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import HTMLResponse
from sqlalchemy import desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db
from app.config import Environment, settings
from app.models.crawl_log import CrawlLog
from app.models.event import Event
from app.models.tree_state import TreeState
from app.services.aitree_service import AitreeService

router = APIRouter()


def _check_access(key: str | None) -> None:
    if settings.environment == Environment.DEVELOPMENT:
        return
    expected = settings.monitor_token
    if not expected:
        raise HTTPException(status_code=403, detail="未配置 MONITOR_TOKEN，监控面板不可用")
    if key != expected:
        raise HTTPException(status_code=401, detail="需要 ?key=<MONITOR_TOKEN>")


@router.get("/monitor", response_class=HTMLResponse)
async def monitor(
    key: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
):
    _check_access(key)

    # 当前 tree_state
    state = await db.scalar(
        select(TreeState).order_by(desc(TreeState.created_at)).limit(1)
    )
    # 最近 crawl_log
    crawl = await db.scalar(
        select(CrawlLog).order_by(desc(CrawlLog.started_at)).limit(1)
    )
    # 总量
    events_total = (await db.scalar(select(func.count(Event.id)))) or 0
    crawl_total = (await db.scalar(select(func.count(CrawlLog.id)))) or 0
    tree_total = (await db.scalar(select(func.count(TreeState.id)))) or 0

    # 本次 crawl 的重点事件
    new_events: list[Event] = []
    if crawl:
        res = await db.execute(
            select(Event)
            .where(Event.crawl_id == crawl.id)
            .order_by(Event.importance.desc())
            .limit(10)
        )
        new_events = list(res.scalars().all())

    # .aitree.json 概览
    aitree_service = AitreeService(db)
    export_blob = await aitree_service.export_aitree_file() if state else {}

    return HTMLResponse(_render(
        state=state, crawl=crawl, events_total=events_total,
        crawl_total=crawl_total, tree_total=tree_total,
        new_events=new_events, export_blob=export_blob,
    ))


def _dt(v: Any) -> str:
    if not v:
        return "—"
    try:
        if isinstance(v, str):
            v = datetime.fromisoformat(v.replace("Z", "+00:00"))
        return v.astimezone().strftime("%Y-%m-%d %H:%M:%S")
    except Exception:
        return str(v)


def _render(
    state: TreeState | None,
    crawl: CrawlLog | None,
    events_total: int,
    crawl_total: int,
    tree_total: int,
    new_events: list[Event],
    export_blob: dict,
) -> str:
    state_rows = []
    if state:
        state_rows = [
            ("version", f"{state.kind} v{state.version} ({state.format or 'static'})"),
            ("source", state.source),
            ("节点 / 枝干 / 连线", f"{state.node_count} / {state.trunk_count} / {state.connection_count}"),
            ("生成时间", _dt(state.generated_at)),
            ("更新时间", _dt(state.created_at)),
            ("备注", escape(state.note or "")),
        ]

    crawl_rows = []
    if crawl:
        crawl_rows = [
            ("类型 / 状态", f"{crawl.crawl_type} / <b>{crawl.status}</b>"),
            ("开始 / 结束", f"{_dt(crawl.started_at)} → {_dt(crawl.finished_at)}"),
            ("耗时(秒)", str(crawl.duration_seconds or "—")),
            ("爬取 / 去重 / 分析 / 入库", f"{crawl.total_crawled} / {crawl.after_dedup} / {crawl.analyzed_count} / {crawl.saved_count}"),
            ("错误数", str(crawl.error_count)),
        ]

    new_rows_html = ""
    if new_events:
        rows = "".join(
            f"<tr><td>{escape(str(e.importance or ''))}</td>"
            f"<td><b>{escape(e.milestone_level or '')}</b></td>"
            f"<td>{escape(e.trunk or '')}</td>"
            f"<td>{escape(e.title or '')}</td>"
            f"<td>{escape((e.ai_summary or e.summary or '')[:80])}</td></tr>"
            for e in new_events
        )
        new_rows_html = (
            '<table class="t"><tr><th>重要度</th><th>等级</th><th>模态</th><th>标题</th><th>AI 摘要</th></tr>'
            f"{rows}</table>"
        )
    else:
        new_rows_html = '<div class="muted">暂无（运行 trigger-digest 后此处显示本周新增 ≤10 节点）</div>'

    state_html = "".join(f"<tr><td>{k}</td><td>{v}</td></tr>" for k, v in state_rows)
    crawl_html = "".join(f"<tr><td>{k}</td><td>{v}</td></tr>" for k, v in crawl_rows)
    trunk_names = ", ".join(escape(t.get("name", "")) for t in (export_blob.get("trunks") or []))

    base = settings.api_prefix
    return f"""<!doctype html><html lang="zh"><head><meta charset="utf-8">
<title>AI Evolution 监控面板</title>
<meta http-equiv="refresh" content="5">
<style>
  body{{font-family:-apple-system,Segoe UI,sans-serif;background:#0b1320;color:#e6edf3;margin:0;padding:24px}}
  h1{{font-size:20px;margin:0 0 4px}} .muted{{color:#7d8590;font-size:13px}}
  .grid{{display:grid;grid-template-columns:1fr 1fr;gap:16px;max-width:1100px;margin:18px 0}}
  .card{{background:#111c2e;border:1px solid #1f2d3d;border-radius:10px;padding:14px}}
  .card h2{{font-size:14px;margin:0 0 10px;color:#58a6ff}}
  table{{border-collapse:collapse;width:100%;font-size:13px}} td,th{{padding:5px 8px;text-align:left;border-bottom:1px solid #1f2d3d;vertical-align:top}}
  .t{{margin-top:8px}} .stat{{display:inline-block;background:#1f2d3d;border-radius:6px;padding:8px 14px;margin:4px 8px 4px 0;font-size:13px}}
  .stat b{{color:#58a6ff;font-size:18px;display:block}} code{{background:#1f2d3d;padding:2px 6px;border-radius:4px;font-size:12px}}
  a{{color:#58a6ff}} .ok{{color:#3fb950}} .warn{{color:#d29922}}
</style></head><body>
<h1>🌳 AI Evolution 监控面板</h1>
<div class="muted">每 5 秒自动刷新 · {datetime.now(timezone.utc).astimezone().strftime('%Y-%m-%d %H:%M:%S')}</div>

<div>
  <span class="stat"><b>{events_total}</b>events 表</span>
  <span class="stat"><b>{crawl_total}</b>crawl_logs</span>
  <span class="stat"><b>{tree_total}</b>tree_state 快照</span>
</div>

<div class="grid">
  <div class="card"><h2>当前 .aitree.json（tree_state 最新行）</h2>
    {'<table>'+state_html+'</table>' if state_rows else '<div class="muted">暂无 .aitree.json，请先导入种子：python scripts/seed_tree_state.py</div>'}
    <div class="muted" style="margin-top:8px">主干：{trunk_names or '—'}</div>
  </div>
  <div class="card"><h2>最近一次爬虫日志</h2>
    {'<table>'+crawl_html+'</table>' if crawl_rows else '<div class="muted">暂无爬虫记录</div>'}
  </div>
</div>

<div class="card" style="max-width:1100px">
  <h2>本次新增重点节点（≤10）</h2>
  {new_rows_html}
</div>

<div class="card" style="max-width:1100px;margin-top:16px">
  <h2>快捷操作</h2>
  <div class="muted">手动触发完整周更流程（需登录 Bearer token）：</div>
  <pre style="background:#0b1320;padding:10px;border-radius:6px;overflow:auto"><code>curl -X POST {base}/admin/trigger-digest \\
  -H "Authorization: Bearer &lt;SUPABASE_JWT&gt;" \\
  -H "Content-Type: application/json" -d '{{"crawl_type":"manual"}}'</code></pre>
  <div class="muted">下载当前 .aitree.json：<a href="{base}/tree/aitree.json">{base}/tree/aitree.json</a></div>
  <div class="muted">前端主数据：<a href="{base}/tree">{base}/tree</a></div>
</div>
</body></html>"""
