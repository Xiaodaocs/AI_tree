# 🧬 AI Evolution · 看着 AI 长大

> 用 3D 生命树呈现 AI 从 ChatGPT 时刻至今的爆发式成长。每周五凌晨自动爬取最新进展、AI 总结重点、树持续生长。

```
                            🌳 AI 生命树
                            │
        ┌───────────────┬───┴───┬───────────────┐
        │               │       │               │
   📝 文本          🎨 图片   🎬 视频        🔧 其他
   🔵 智慧蓝       🟣 意识紫   🟠 能量橙      🟢 生命绿
   GPT/Claude/Qwen  MJ/SD/Flux  Sora/Runway   DeepSeek/Suno
```

---

## 一、项目主旨

**"看着 AI 长大"**--把 2023 年 3 月（ChatGPT 发布）以来 AI 领域的爆发式发展，用一棵**持续生长的 3D 生命树**呈现出来。

不是干瘪的时间线，也不是枯燥的列表，而是一棵**有生命感**的树：
- **新进展 = 新枝叶**：每周五自动长出新的节点和枝干。
- **重要性 = 发光程度**：S 级如太阳（金色光晕），A 级如恒星，C/D 级如星空背景。
- **行业演化 = 枝干分叉**：新行业、新模态出现时，树会长出新的主干或分支。
- **时间轴 = 树的高度**：从底部（2023.03）向上生长，越往上越繁茂。

让 AI 从业者、投资者、学生、黑客松评委都能**一眼看清 AI 是怎么一步步走到今天的**。

---

## 二、核心理念

### 1. 发展 = 生长
AI 的发展不是线性轴，而是一棵从种子（ChatGPT）发芽、不断分叉、越長越繁茂的树。时间从底部向上，枝干向外伸展。

### 2. 四大模态主干
按 AI 的**内容模态**作为一级分类，四条主干互相缠绕：
| 模态 | 颜色 | 含义 | 代表 |
|---|---|---|---|
| 📝 文本 | 🔵 智慧蓝 | 语言理解/生成 | GPT、Claude、Qwen、文心、Kimi |
| 🎨 图片 | 🟣 意识紫 | 图像生成/理解 | Midjourney、DALL·E、Stable Diffusion、Flux |
| 🎬 视频 | 🟠 能量橙 | 视频生成/理解 | Sora、Runway、Kling、即梦、Veo |
| 🔧 其他 | 🟢 生命绿 | 代码/推理/语音/音乐/科学 | DeepSeek-R1、Suno、Whisper、AlphaFold |

### 3. 重要性 = 视觉权重
颜色明度 + 节点大小 + 发光层数，三重编码重要性：
`S 级（太阳） > A 级（恒星） > B 级（行星） > C 级（小行星） > D 级（尘埃）`

### 4. 五维筛选
除了模态，每个事件还有四个属性标签，支持组合筛选：**开源属性 / 所属国家 / 底层架构 / 核心技术**。

### 5. 周更演化
每周五 00:00 后端自动：爬取 13 个数据源 → AI 去重/分类/评分/总结 → 选出本周最重要的进展（≤10 条）→ 在最新 `.aitree.json` 上"修补"出新的节点和枝干 → 前端自动刷新，新节点以脉冲动画出现。

---

## 三、功能特性

- 🌳 **3D 生命树**：React Three Fiber 渲染，四大主干径向分布，节点按重要性发光，Bloom 后处理营造神圣感。
- 🎨 **动态枝干**：树的结构（主干→分类→事件）由数据驱动，新行业出现时自动长出新分支。
- 🔍 **五维筛选**：模态/开源/国家/架构/技术多选组合，实时过滤。
- ⏳ **年轮时间轴**：底部时间滑块，拖动回看任意时段的 AI 树状态。
- 👤 **账户系统**：Supabase Auth 邮箱登录，管理端点鉴权。
- 📥 **导入/导出**：支持 `.aitree.json` 格式，可离线分享/备份整棵树。
- ⚡ **实时更新**：WebSocket 推送，周更完成后前端自动刷新。
- 📊 **监控面板**：`/admin/monitor` 可视化数据库状态、爬虫日志、本周新增节点与枝干。
- 🤖 **全自动周更**：APScheduler 每周五 0 点触发爬虫 + AI 总结 + 树生长，无需人工。

---

## 四、技术架构

```
┌──────────────┐   HTTPS/WS    ┌──────────────────┐
│ 前端 Vercel  │ ─────────────▶│ 后端 Fly.io      │
│ Next.js+R3F  │               │ FastAPI          │
│ +Supabase-js │ ◀─────────────│ +APScheduler     │
└──────┬───────┘   .aitree.json │ (周五0点)        │
       │ (Auth JWT)              └────────┬─────────┘
       ▼                                  ▼
┌──────────────────────────────────────────┐
│            Supabase                       │
│  PostgreSQL+pgvector │ Auth              │
│  events(全量) / tree_state(.aitree.json) │
└──────────────────────────────────────────┘
```

### 数据流（核心）
```
13 个数据源 ──▶ 爬虫 ──▶ 去重 ──▶ AI 分析 ──▶ events 表（上千条全量，AI 总结好）
                                  (分类/评分/总结)        │
                                                         ▼
                          每周选 ≤10 重点 + 新枝干 ──▶ tree_state（.aitree.json 精选）
                                                         │
                                                         ▼
                                              GET /api/v1/tree ──▶ 前端 3D 渲染
```
- **events 表**：全量 AI 处理好的数据（爬虫产出的上千条），`/events/*` 接口可查。
- **tree_state**：前端渲染用的精选 `.aitree.json`（~50-200 节点），每周长 ≤10 新节点 + 新枝干。

### 技术栈

| 层 | 技术 |
|---|---|
| 前端 | Next.js 14 (App Router) · React Three Fiber + Drei · postprocessing (Bloom) · Zustand · TanStack Query · TailwindCSS · GSAP |
| 后端 | FastAPI · SQLAlchemy 2 (async) · APScheduler · Alembic · PyJWT |
| 数据库 | Supabase（PostgreSQL + pgvector + Auth） |
| AI | 火山方舟 kimi-k3（OpenAI 兼容）|
| 爬虫 | httpx · feedparser · 13 个数据源（arXiv / HN / RSS / GitHub / 中文媒体 / 官方博客 …）|
| 部署 | 前端 Vercel · 后端 Fly.io · DB Supabase |

---

## 五、项目结构

```
AI_tree_last/
├── frontend/                 # Next.js 前端
│   └── src/
│       ├── components/       # 3D 树组件、布局、卡片、auth
│       ├── lib/              # api 客户端、布局算法、.aitree.json 解析
│       ├── store/            # Zustand 状态
│       └── types/
├── backed/                   # FastAPI 后端
│   ├── app/
│   │   ├── api/v1/           # 路由：tree/events/filters/admin/monitor
│   │   ├── services/         # aitree_service / weekly_digest_service / tree_service
│   │   ├── crawlers/         # 13 个数据源爬虫
│   │   ├── analysis/         # AI 分类/评分/总结管线
│   │   ├── core/             # scheduler / auth / tree_layout
│   │   └── models/           # SQLAlchemy 模型（含 tree_state）
│   ├── scripts/              # seed_tree_state.py / run_weekly_local.bat
│   └── docker/               # Dockerfile + compose
├── docs/                     # 设计文档 + 部署文档
├── scripts/                  # .aitree.json 生成脚本
└── *.aitree.json             # 数据文件（187 节点种子等）
```

---

## 六、快速开始（本地）

### 6.1 后端
```powershell
cd backed
py -3.12 -m venv .venv
.venv\Scripts\pip install -e .
# 编辑 .env，填 DATABASE_URL（本地 PG 或 Supabase）、LLM_API_KEY、SUPABASE_*
.venv\Scripts\python.exe -m alembic upgrade head
.venv\Scripts\python.exe scripts\seed_tree_state.py ..\ai-tree-3d-v2.aitree.json
.venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### 6.2 前端
```powershell
cd frontend
copy .env.example .env.local   # 填 NEXT_PUBLIC_API_URL=http://localhost:8000 等
npm install
npm run dev
```
打开 `http://localhost:3000`。后端在跑则从后端数据渲染；没起则自动降级到内置演示数据。

### 6.3 一键跑周更全流程（本地测试）
```powershell
cd backed
scripts\run_weekly_local.bat
```
然后看 `http://localhost:8000/api/v1/admin/monitor`（开发模式免 key）。

---

## 七、部署

完整部署步骤见 **[docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md)**，前置准备见 **[docs/PREPARE.md](./docs/PREPARE.md)**。

一句话：前端 Vercel + 后端 Fly.io + 数据库 Supabase，正常运营全在免费额度内。

---

## 八、文档索引

| 文档 | 说明 |
|---|---|
| **README.md**（本文） | 项目主旨与简介 |
| [docs/PROJECT_SPEC.md](./docs/PROJECT_SPEC.md) | 项目总体设计（四主干、颜色系统、数据结构） |
| [docs/总体数据分类和结构设计.md](./docs/总体数据分类和结构设计.md) | 分类宪法：模态驱动 + 五维属性 |
| [docs/PROJECT_FILE_FORMAT.md](./docs/PROJECT_FILE_FORMAT.md) | `.aitree.json` 文件格式规范 |
| [docs/PREPARE.md](./docs/PREPARE.md) | 上线准备：外部服务选型与凭据清单 |
| [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) | 部署方案：Vercel + Fly.io + Supabase 全流程 |
| [backed/API.md](./backed/API.md) | 后端 API 文档 |

---

## 九、费用

正常运营下**全部在免费额度内**：
- Vercel 前端、Fly.io 后端（1 台 256MB 常驻）、Supabase（500MB DB + Auth）、火山方舟 LLM（每周几千 token，极低）。

---

## 十、License

MIT

---

*用 3D 生命树，看着 AI 长大。* 🌳
