# AI Evolution 后端 API 文档

> Base URL: `http://127.0.0.1:8000/api/v1`

---

## 通用约定

### 响应格式

所有接口统一返回 JSON，外层结构：

```json
{
  "success": true,
  "data": { ... },
  "error": null,
  "meta": { ... }
}
```

分页接口额外包含 `meta`：

```json
{
  "success": true,
  "data": [ ... ],
  "meta": {
    "total": 150,
    "page": 1,
    "page_size": 50,
    "total_pages": 3
  }
}
```

### 枚举值速查

| 字段 | 可选值 |
|---|---|
| `trunk` | `text` / `image` / `video` / `other` |
| `open_source` | `closed` / `open` / `semi` |
| `country` | `us` / `china` / `europe` / `japan` / `other` |
| `milestone_level` | `S`(最重要) / `A` / `B` / `C` / `D` |
| `importance` | 浮点数 1.0 ~ 10.0 |
| `node_type` | `root` / `trunk` / `series` / `event` |

---

## 1. 健康检查

### GET /health

检查服务状态。

**响应示例：**

```json
{
  "status": "healthy",
  "timestamp": "2026-07-23T14:00:00Z",
  "checks": {
    "database": "healthy",
    "redis": "healthy",
    "last_crawl": {
      "date": "2026-07-23T12:00:00Z",
      "status": "completed"
    }
  }
}
```

---

## 2. 事件 (Events)

### GET /events

分页查询事件列表。

| 参数 | 类型 | 必填 | 默认 | 说明 |
|---|---|---|---|---|
| `trunk` | string | 否 | - | 按主干筛选：`text`/`image`/`video`/`other` |
| `category` | string | 否 | - | 按系列/分类筛选 |
| `min_importance` | float | 否 | 1.0 | 最低重要度 (1~10) |
| `start_date` | date | 否 | - | 起始日期，格式 `YYYY-MM-DD` |
| `end_date` | date | 否 | - | 结束日期 |
| `sort_by` | string | 否 | date | 排序字段：`date`/`importance`/`created_at` |
| `sort_order` | string | 否 | desc | `asc`/`desc` |
| `page` | int | 否 | 1 | 页码 |
| `page_size` | int | 否 | 50 | 每页条数 (最大 200) |

**响应 `data[]` 字段：**

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | UUID | 事件 ID |
| `title` | string | 标题 |
| `summary` | string? | 摘要 |
| `date` | date | 事件日期 |
| `source` | string | 数据来源 |
| `source_id` | string? | 来源 ID |
| `url` | string? | 原文链接 |
| `image_url` | string? | 图片链接 |
| `trunk` | string | 主干分类 |
| `category` | string? | 系列/分支名称 |
| `subcategory` | string? | 子分类 |
| `open_source` | string? | 开源状态 |
| `country` | string? | 国家 |
| `architecture` | string? | 模型架构 |
| `core_techs` | string[] | 核心技术列表 |
| `ai_summary` | string? | AI 生成的摘要 |
| `ai_insight` | string? | AI 生成的洞察 |
| `importance` | float? | 重要度 1~10 |
| `milestone_level` | string? | 里程碑等级 |
| `tags` | string[] | 标签 |
| `position_x/y/z` | float? | 3D 坐标 |
| `node_size` | float? | 节点大小 |
| `node_shape` | string | 节点形状，默认 sphere |
| `created_at` | datetime | 创建时间 |
| `updated_at` | datetime | 更新时间 |

**请求示例：**

```
GET /api/v1/events?trunk=text&min_importance=5&page=1&page_size=20
```

---

### GET /events/search

全文搜索事件。

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `q` | string | 是 | 搜索关键词 |
| `trunk` | string | 否 | 按主干筛选 |
| `page` | int | 否 | 页码 |
| `page_size` | int | 否 | 每页条数 (最大 100) |

```
GET /api/v1/events/search?q=GPT&trunk=text&page=1
```

---

### GET /events/{event_id}

获取单个事件详情，包含关联事件。

**路径参数：**
- `event_id` — 事件 UUID

**响应：**

```json
{
  "success": true,
  "data": {
    "event": { /* EventSchema */ },
    "related_events": [ /* 关联事件列表 */ ]
  }
}
```

---

## 3. 树状结构 (Tree) — 核心接口

### GET /tree

获取 3D 树状可视化布局数据。前端用它渲染整个 AI 技术演化树。

| 参数 | 类型 | 必填 | 默认 | 说明 |
|---|---|---|---|---|
| `trunk` | string | 否 | - | 只返回某个主干 |
| `min_importance` | float | 否 | 1.0 | 最低重要度 |
| `start_date` | date | 否 | - | 起始日期 |
| `end_date` | date | 否 | - | 结束日期 |
| `limit` | int | 否 | 500 | 单主干最大事件数 |
| `include_connections` | bool | 否 | true | 是否包含事件间关联 |

**响应结构：**

```json
{
  "success": true,
  "data": {
    "nodes": [ /* 所有节点 */ ],
    "connections": [ /* 节点间连线 */ ],
    "trunk_paths": [ /* 主干路径曲线 */ ],
    "generated_at": "2026-07-23T14:00:00Z",
    "version": 1
  },
  "meta": {
    "total_nodes": 59,
    "total_connections": 56,
    "last_updated": "2026-07-23T14:00:00Z"
  }
}
```

#### nodes[] — 节点对象

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | UUID | 节点唯一 ID |
| `node_type` | string | 节点类型：`root`/`trunk`/`series`/`event` |
| `title` | string | 显示名称 |
| `position` | [x,y,z] | 3D 坐标 |
| `size` | float | 节点半径 |
| `color` | string | 颜色 (#RRGGBB) |
| `glow_color` | string | 发光颜色 |
| `shape` | string | 形状：`sphere`/`octahedron` |
| `opacity` | float | 不透明度 |
| `is_new` | bool | 是否新节点 |
| `pulse_intensity` | float | 脉冲动画强度 |
| `trunk` | string | 所属主干 |
| `category` | string | 所属系列/分支 |
| `importance` | float | 重要度 |
| `milestone_level` | string | 里程碑等级 |
| `level` | **int** | **节点层级** 0=根 1=主干 2=系列 3=事件 |
| `parent_node_id` | **UUID?** | **父节点 ID**，用于构建树层级 |
| `child_count` | **int** | **子节点数量**，用于判断是否可展开 |

#### connections[] — 连线对象

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | UUID | 连线 ID |
| `source_event_id` | UUID | 起点节点 ID |
| `target_event_id` | UUID | 终点节点 ID |
| `relation_type` | string | 关系类型：`derivation`(衍生) |
| `strength` | float | 关联强度 0~1 |
| `color` | string | 连线颜色 |
| `line_style` | string | 线型：`solid`/`dashed` |
| `has_arrow` | bool | 是否带箭头 |

#### trunk_paths[] — 主干路径（贝塞尔曲线）

| 字段 | 类型 | 说明 |
|---|---|---|
| `trunk` | string | 主干名称 |
| `color` | string | 路径颜色 |
| `curve_points` | [[x,y,z],...] | 曲线控制点 |
| `base_radius` | float | 起始半径 |
| `top_radius` | float | 末端半径 |
| `height` | float | 路径高度 |

#### 前端渲染指南

**构建树层级：**

```javascript
// 按 parent_node_id 构建父子关系
const nodeMap = {};
nodes.forEach(n => nodeMap[n.id] = n);

nodes.forEach(n => {
  if (n.parent_node_id) {
    const parent = nodeMap[n.parent_node_id];
    if (parent) {
      parent.children = parent.children || [];
      parent.children.push(n);
    }
  }
});

// 根节点是 level=0 的那个
const root = nodes.find(n => n.level === 0);
```

**渲染层级：**

```
Level 0: root     "AI Evolution"           (1 个)
  ├─ Level 1: trunk   "文本/图片/视频/其他"    (4 个)
  │   ├─ Level 2: series  "GPT 系列" ...     (静态 + 动态分支)
  │   │   ├─ Level 3: event   "具体文章"     (N 个)
  │   │   └─ Level 3: series  "子分支"       (动态子分支)
  │   └─ ...
  └─ ...
```

---

### GET /tree/branches/new

查询新分支创建日志。前端轮询此接口来发现新分支。

| 参数 | 类型 | 必填 | 默认 | 说明 |
|---|---|---|---|---|
| `unread_only` | bool | 否 | true | 只返回未读的 |

**响应：**

```json
{
  "success": true,
  "data": {
    "new_branches": [
      {
        "id": "uuid",
        "branch_id": "uuid",
        "branch_name": "量子芯片",
        "branch_label": "量子芯片",
        "trunk": "text",
        "level": 1,
        "parent_branch_id": null,
        "parent_branch_name": null,
        "trigger_title": "量子计算突破：首个1000量子比特芯片问世",
        "is_read": false,
        "created_at": "2026-07-23T14:06:31Z"
      }
    ],
    "unread_count": 3,
    "total_count": 3
  }
}
```

**前端使用建议：** 每 30 秒轮询一次，`unread_count > 0` 时弹窗提示用户"新增了 N 个技术分支"。

---

### POST /tree/branches/{log_id}/read

标记单条分支日志为已读。

**路径参数：** `log_id` — 日志 UUID

**响应：** 返回更新后的日志对象。

---

### POST /tree/branches/read-all

标记所有分支日志为已读。

**响应：** `{"success": true, "data": {"message": "All branches marked as read"}}`

---

### GET /tree/stats

获取树状数据统计。

**响应示例：**

```json
{
  "success": true,
  "data": {
    "total_events": 150,
    "trunk_counts": {
      "text": 80,
      "image": 30,
      "video": 25,
      "other": 15
    },
    "total_connections": 45
  }
}
```

---

### GET /tree/{snapshot_date}

获取历史快照数据。

**路径参数：** `snapshot_date` — 日期，格式 `YYYY-MM-DD`

---

## 4. 时间线 (Timeline)

### GET /timeline

获取按时间组织的事件数据，用于时间线视图。

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `trunk` | string | 否 | 按主干筛选 |
| `start_date` | date | 否 | 起始日期 |
| `end_date` | date | 否 | 结束日期 |

```
GET /api/v1/timeline?trunk=text&start_date=2025-01-01&end_date=2026-01-01
```

---

## 5. 关联关系 (Connections)

### GET /connections

分页查询事件间关联关系。

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `relation_type` | string | 否 | 关系类型筛选 |
| `page` | int | 否 | 页码 |
| `page_size` | int | 否 | 每页条数 (最大 200) |

---

### GET /connections/{event_id}

查询某个事件的所有关联关系。

**路径参数：** `event_id` — 事件 UUID

---

## 6. 管理接口 (Admin)

### POST /admin/trigger-crawl

手动触发爬虫任务。

**请求体：**

```json
{
  "crawl_type": "manual",
  "data_sources": ["rss", "chinese_media"]
}
```

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `crawl_type` | string | 是 | `weekly`/`daily`/`manual` |
| `data_sources` | string[] | 否 | 数据源列表，不传则全部 |

---

### GET /admin/crawl-logs

查看爬虫运行日志。

| 参数 | 类型 | 必填 | 默认 | 说明 |
|---|---|---|---|---|
| `page` | int | 否 | 1 | 页码 |
| `page_size` | int | 否 | 20 | 每页条数 |

**响应 data[] 字段：**

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | UUID | 日志 ID |
| `crawl_type` | string | 爬取类型 |
| `started_at` | datetime | 开始时间 |
| `finished_at` | datetime? | 结束时间 |
| `status` | string | 状态：`running`/`completed`/`failed` |
| `total_crawled` | int | 爬取总数 |
| `after_dedup` | int | 去重后数量 |
| `analyzed_count` | int | 分析后数量 |
| `saved_count` | int | 最终入库数量 |
| `error_count` | int | 错误数 |
| `duration_seconds` | float? | 耗时 |
| `source_stats` | object | 各数据源统计 |
| `error_log` | object[] | 错误详情 |

---

### POST /admin/recalculate-layout

触发树布局重新计算。

---

## 7. WebSocket

### ws://127.0.0.1:8000/ws/tree

实时推送树状结构更新。

**连接后自动收到：**

```json
{
  "channel": "system",
  "data": {
    "type": "connected",
    "connection_id": "uuid",
    "message": "Connected to AI Evolution tree updates"
  }
}
```

**订阅频道：**

```json
{ "type": "subscribe", "channel": "events" }
```

**心跳：** 每 30 秒无活动时服务端发送 `{"channel": "system", "data": {"type": "heartbeat"}}`

---

## 数据管线流程

前端了解数据从何而来有助于理解数据含义：

```
RSS/博客源 → 爬虫引擎 → 去重(内容哈希+源ID) → 分析管线
  ├─ 分类器(关键词匹配主干/系列) → trunk + category
  ├─ 标签器(开源/国家/架构/核心技术) → tags
  ├─ 评分器(重要度/里程碑) → importance + milestone_level
  ├─ 动态分类器(AI相关? → 匹配已有分支? → 创建新分支) → 动态 category
  └─ AI总结器(千问API) → ai_summary + ai_insight
                ↓
          写入数据库(events表)
          写入分支日志(branch_creation_logs表)
                ↓
          前端 GET /tree → 树状可视化
          前端轮询 GET /tree/branches/new → 新分支通知
```