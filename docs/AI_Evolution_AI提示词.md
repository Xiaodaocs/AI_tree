# 🚀 AI Evolution — 一次成型 AI 提示词 (v3.0)

> 将以下提示词完整复制给 AI 编程助手（Cursor / Claude Code / Copilot Workspace 等），即可一次性生成完整项目。
> 分为 **后端提示词** 和 **前端提示词** 两部分，建议先生成后端再生成前端。
> **基于模态驱动分类体系**: 📝文本(🔵蓝) · 🎨图片(🟣紫) · 🎬视频(🟠橙) · 🔧其他(🟢绿)
> **分类宪法**: 详见 `docs/总体数据分类和结构设计.md`

---

## 📋 使用说明

1. **推荐执行顺序**：后端 → 前端 → 联调
2. **每个提示词** 可在一次对话中完成，如果被截断请说"继续"
3. **前提条件**：Node.js 18+、Python 3.12+、Docker、pnpm、OpenAI API Key
4. **颜色深浅 = 重要性**：S级最亮最大+金色光晕 → D级最暗最小+半透明
5. **属性筛选器**：5 个维度（模态/开源/国家/架构/技术）同时支持 OR+AND 组合筛选

---

## 🔧 后端一次成型提示词

复制以下全部内容发送给 AI：

---

````
你是一个高级 Python 后端工程师。请帮我一次性搭建完整的 FastAPI 后端项目：**AI Evolution** — AI 技术发展 3D 可视化平台后端。

## 项目核心功能

1. **定时爬虫**：每周五凌晨 00:00 自动爬取 AI 领域信息（arXiv、Hacker News、官方博客 RSS、GitHub、中文媒体等 20 个数据源）
2. **AI 分析管线**：对爬取内容用 LLM 进行**模态分类**、属性标签提取、重要性评分、关联发现
3. **3D 树形布局计算**：将事件映射到 3D 坐标（X=时间, Y=四模态, Z=重要性）
4. **REST API + WebSocket**：为前端提供树布局数据、事件详情、筛选、实时推送

## ⭐ 分类体系（核心，必须严格遵循）

### Level 1: 四大模态主干

```
📝 文本 (text)   — 语言理解与生成（GPT/Claude/LLaMA/Qwen/文心/Kimi/豆包/GLM/Mistral/Grok...）
🎨 图片 (image)  — 图像生成与理解（Midjourney/DALL·E/Stable Diffusion/Flux/文心一格/通义万相...）
🎬 视频 (video)  — 视频生成与理解（Sora/Runway Gen3/Kling/即梦/Pika/Veo/Luma...）
🔧 其他 (other)  — 代码/推理/语音/音乐/多模态/科学（CodeLlama/DeepSeek-R1/Whisper/Suno/AlphaFold...）
```

### Level 2: 具体模型系列

每个模态下按系列组织，例如：
- text → gpt_series, claude_series, gemini_series, llama_series, china_llm, mistral_series, grok_series
- image → image_gen (Midjourney/DALL·E/SD/Flux/...), image_edit, image_enhance, 3d_gen
- video → text_to_video (Sora/Runway/Kling/即梦/Pika/Veo/...), video_edit, motion
- other → code, reasoning, audio, music, unified_multimodal, domain_specific

### Level 3: 五大属性标签（每个事件都有）

```typescript
// 开源属性
open_source: 'closed' | 'open' | 'semi';

// 所属国家
country: 'us' | 'china' | 'europe' | 'japan' | 'other';

// 底层架构
architecture: 'Decoder-Only' | 'MoE混合专家' | '统一多模态原生' | 'Encoder-Decoder' | 'Diffusion' | 'SSM/Mamba' | 'other';

// 核心技术（多选）
core_techs: string[];
// 可选值: "RLHF对齐", "超长上下文", "知识增强", "视觉跨模态", "实时联网",
//         "Agent原生", "代码专项微调", "数学推理增强", "扩散生成",
//         "视频时序建模", "语音原生融合", "轻量化注意力", "自回归预训练"
```

### 颜色映射

```
📝 文本 → 🔵 智慧蓝 #4A90D9 (HSL 210,55%,57%)  Y轴 = -18
🎨 图片 → 🟣 意识紫 #9B6FD4 (HSL 275,55%,60%)  Y轴 = -6
🎬 视频 → 🟠 能量橙 #E8873A (HSL 28,72%,57%)   Y轴 = +6
🔧 其他 → 🟢 生命绿 #4CC97A (HSL 150,55%,55%)  Y轴 = +18

重要性等级 → 颜色深浅:
S级: 最鲜艳+金色描边#FFD700, 2.0x大小, 3层bloom
A级: 鲜艳标准色, 1.5x, 1层bloom
B级: 标准, 1.0x
C级: 较低饱和, 0.6x
D级: 半透明, 0.35x
```

## 技术栈

- **Python 3.12** + **FastAPI**（异步）
- **Celery** + **Celery Beat** + **Redis**（定时任务）
- **PostgreSQL 15** + **pgvector**（数据库 + 向量搜索）
- **SQLAlchemy 2.0** async + **Alembic**
- **httpx** + **feedparser** + **Playwright**（爬虫）
- **OpenAI API**（分类 + 评分 + 关联 + 嵌入）
- **Pydantic v2** + **structlog** + **pytest**
- **Docker Compose** + **uv**

## 项目目录结构

```
backend/
├── app/
│   ├── main.py                    # FastAPI 入口
│   ├── config.py                  # Pydantic Settings
│   ├── database.py                # async session
│   ├── models/
│   │   ├── base.py                # id, timestamps
│   │   ├── event.py               # 事件（含 trunk/category/open_source/country/architecture/core_techs）
│   │   ├── connection.py          # 关联关系（5种类型）
│   │   ├── crawl_log.py
│   │   └── tree_snapshot.py
│   ├── schemas/
│   │   ├── event.py               # 事件 Schema（含所有属性标签字段）
│   │   ├── tree.py                # 树布局 Schema
│   │   ├── api.py                 # ApiResponse 统一外壳
│   │   └── filter.py              # 筛选器 Schema（trunk/open/country/arch/tech）
│   ├── api/v1/
│   │   ├── events.py              # CRUD + 全文搜索 + 多维筛选
│   │   ├── tree.py                # 3D 树布局
│   │   ├── timeline.py
│   │   ├── connections.py
│   │   ├── filters.py             # 获取筛选器选项列表
│   │   ├── admin.py               # 手动触发爬虫
│   │   └── health.py
│   ├── services/
│   │   ├── event_service.py       # 含 filter_events() 多维筛选
│   │   ├── tree_service.py
│   │   ├── crawl_service.py
│   │   └── notification_service.py
│   ├── crawlers/
│   │   ├── base.py                # BaseCrawler
│   │   ├── registry.py            # 装饰器注册
│   │   ├── pipeline.py            # 并行→清洗→去重→过滤
│   │   ├── sources/
│   │   │   ├── arxiv_crawler.py
│   │   │   ├── hackernews_crawler.py
│   │   │   ├── rss_aggregator.py  # 多源 RSS（OpenAI/DeepMind/Anthropic/Meta/NVIDIA/HF博客+中文媒体）
│   │   │   ├── github_trending.py
│   │   │   ├── chinese_media.py   # 机器之心/36Kr（RSS→httpx→Playwright 三级降级）
│   │   │   └── papers_with_code.py
│   │   └── middleware/
│   │       ├── rate_limiter.py
│   │       └── retry.py
│   ├── analysis/
│   │   ├── pipeline.py            # 分析管线编排
│   │   ├── classifier.py          # LLM 分类（trunk=文本/图片/视频/其他 + category）
│   │   ├── tagger.py              # ⭐ 属性标签提取（open_source/country/architecture/core_techs）
│   │   ├── scorer.py              # LLM 评分
│   │   ├── correlator.py          # 向量相似度 + LLM 关联发现
│   │   ├── embedder.py
│   │   └── layout_engine.py       # 3D 布局（四模态 Y 轴分布）
│   └── tasks/
│       ├── crawl_task.py          # 周/日/手动
│       └── maintenance_task.py
├── migrations/
├── tests/
├── scripts/seed_data.py           # 初始里程碑数据（涵盖四模态）
├── docker/docker-compose.yml
├── pyproject.toml
└── .env.example
```

## 数据库核心表

```sql
CREATE TABLE events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    summary TEXT,
    url TEXT,
    source VARCHAR(100) NOT NULL,
    source_id VARCHAR(500),
    date DATE NOT NULL,
    
    -- Level 1: 模态主干
    trunk VARCHAR(20) NOT NULL CHECK (trunk IN ('text', 'image', 'video', 'other')),
    
    -- Level 2: 模型系列
    category VARCHAR(50),              -- gpt_series, claude_series, midjourney...
    subcategory VARCHAR(50),           -- gpt-4o, claude-3.5, mj-v6...
    
    -- Level 3: 属性标签（核心新增！）
    open_source VARCHAR(10) CHECK (open_source IN ('closed', 'open', 'semi')),
    country VARCHAR(20) CHECK (country IN ('us', 'china', 'europe', 'japan', 'other')),
    architecture VARCHAR(50),          -- Decoder-Only, MoE混合专家, 统一多模态原生...
    core_techs TEXT[] DEFAULT '{}',    -- ["RLHF对齐", "超长上下文", ...]
    
    -- 评分
    importance NUMERIC(3,2) CHECK (importance BETWEEN 1 AND 10),
    sentiment NUMERIC(3,2) CHECK (sentiment BETWEEN -1 AND 1),
    milestone_level CHAR(1) CHECK (milestone_level IN ('S', 'A', 'B', 'C', 'D')),
    
    -- 扩展
    tags TEXT[] DEFAULT '{}',
    metadata JSONB DEFAULT '{}',
    embedding vector(1536),
    content_hash VARCHAR(64) UNIQUE,
    
    -- 3D 布局
    position_x NUMERIC(8,4),
    position_y NUMERIC(8,4),
    position_z NUMERIC(8,4),
    node_size NUMERIC(4,2),
    node_shape VARCHAR(20) DEFAULT 'diamond',
    
    -- 公司/版本信息
    company VARCHAR(100),
    version VARCHAR(50),
    user_count INT,
    parameters VARCHAR(20),
    context_length INT,
    
    crawl_id UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 属性标签索引（支持筛选器高效查询）
CREATE INDEX idx_events_trunk ON events(trunk);
CREATE INDEX idx_events_open ON events(open_source);
CREATE INDEX idx_events_country ON events(country);
CREATE INDEX idx_events_arch ON events(architecture);
CREATE INDEX idx_events_techs ON events USING GIN(core_techs);
CREATE INDEX idx_events_date ON events(date DESC);
CREATE INDEX idx_events_importance ON events(importance DESC);
CREATE INDEX idx_events_embedding ON events USING ivfflat (embedding vector_cosine_ops);
CREATE INDEX idx_events_trunk_date ON events(trunk, date DESC);

-- 关联表
CREATE TABLE connections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_event_id UUID REFERENCES events(id) ON DELETE CASCADE,
    target_event_id UUID REFERENCES events(id) ON DELETE CASCADE,
    relation_type VARCHAR(30) NOT NULL CHECK (
        relation_type IN ('tech_support', 'demand_driven', 'co_evolution', 'competition', 'derivation')
    ),
    strength NUMERIC(3,2),
    description TEXT,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(source_event_id, target_event_id)
);
```

## API 设计

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/v1/events | 分页列表（支持 trunk/open/country/arch/tech 多维筛选） |
| GET | /api/v1/events/:id | 详情 + 关联事件 |
| GET | /api/v1/events/search?q= | 全文搜索 |
| GET | /api/v1/tree | 3D 树布局（nodes + connections） |
| GET | /api/v1/tree/:date | 历史快照 |
| GET | /api/v1/timeline | 按月聚合 |
| GET | /api/v1/filters/options | 获取筛选器所有可选值列表 |
| POST | /api/v1/admin/trigger-crawl | 手动触发 |
| WS | /ws/tree | 实时推送 |

### 筛选 API 示例

```
GET /api/v1/events?trunk=text&open=open&country=china&arch=MoE混合专家&tech=RLHF对齐,超长上下文
→ 返回: 中国/开源/MoE架构/且包含RLHF或超长上下文技术的文本类模型
```

### 筛选器选项 API

```json
// GET /api/v1/filters/options
{
  "trunk": ["text", "image", "video", "other"],
  "open_source": ["closed", "open", "semi"],
  "country": ["us", "china", "europe", "japan"],
  "architecture": ["Decoder-Only", "MoE混合专家", "统一多模态原生", "Encoder-Decoder", "Diffusion", "SSM/Mamba"],
  "core_techs": ["RLHF对齐", "超长上下文", "知识增强", "视觉跨模态", "实时联网", "Agent原生", "代码专项微调", "数学推理增强", "扩散生成", "视频时序建模", "语音原生融合", "轻量化注意力"]
}
```

## 3D 布局规则

```
Y 轴（模态分离）: text=-18, image=-6, video=+6, other=+18
X 轴（时间）: 2023.03→0 到 2026.12→100
Z 轴（重要性）: S级35-45, A级25-35, B级15-25, C级5-15, D级0-5
力导向微调: 50 次迭代避免重叠
```

## AI 分类器 prompt 示例

```
分析以下 AI 事件，进行分类和属性标签提取：

标题: {title}
摘要: {summary}

## 一级分类（模态）:
- text: 语言理解/生成（聊天、问答、写作、翻译）
- image: 图像生成/编辑/理解
- video: 视频生成/编辑/理解
- other: 代码/推理/语音/音乐/科学/多模态统一

## 属性标签:
- open_source: closed（仅API/产品）/ open（权重公开）/ semi（部分开放）
- country: us / china / europe / japan / other
- architecture: Decoder-Only / MoE混合专家 / 统一多模态原生 / Encoder-Decoder / Diffusion / SSM
- core_techs: 从以下选择所有适用的:
  RLHF对齐, 超长上下文, 知识增强, 视觉跨模态, 实时联网, Agent原生,
  代码专项微调, 数学推理增强, 扩散生成, 视频时序建模, 语音原生融合, 轻量化注意力

返回 JSON:
{
  "trunk": "text|image|video|other",
  "category": "模型系列名",
  "subcategory": "具体模型名",
  "open_source": "closed|open|semi",
  "country": "us|china|europe|japan|other",
  "architecture": "...",
  "core_techs": ["...", "..."],
  "importance": 7.5,
  "sentiment": 0.6,
  "milestone_level": "A"
}
```

## 调度配置

```python
beat_schedule = {
    "weekly-full-crawl": crontab(hour=0, minute=0, day_of_week=5),   # 每周五 00:00
    "daily-incremental-crawl": crontab(hour=6, minute=30),            # 每天 06:30
}
```

## 请生成

一次性生成所有核心文件，完整可运行实现，不用 TODO 或 pass 省略。包含：
1. 所有 Python 文件（完整实现）
2. pyproject.toml（全部依赖）
3. alembic.ini + migrations
4. docker-compose.yml + Dockerfile
5. .env.example
6. seed_data.py（至少 20 个 S/A 级里程碑，涵盖四模态：文本GPT/Claude/文心/Qwen、图片Midjourney/SD、视频Sora/Runway、其他DeepSeek-R1/Suno）
7. 至少 5 个测试用例（含筛选器测试）
8. 完善的错误处理和结构化日志
````

---

## 🎨 前端一次成型提示词

复制以下全部内容发送给 AI：

---

````
你是一个高级前端工程师和 3D 可视化专家。请帮我一次性搭建完整的 Next.js 前端项目：**AI Evolution** — 以 3D 生命树展示 AI 技术发展的可视化平台。

## ⭐ 核心视觉：模态驱动四色主干 + 属性筛选器

### 四大模态主干颜色（必须严格遵循）

```
📝 文本 (text)   — 🔵 智慧蓝 #4A90D9  (HSL 210,55%,57%)  Y轴=-18
🎨 图片 (image)  — 🟣 意识紫 #9B6FD4  (HSL 275,55%,60%)  Y轴=-6
🎬 视频 (video)  — 🟠 能量橙 #E8873A  (HSL 28,72%,57%)   Y轴=+6
🔧 其他 (other)  — 🟢 生命绿 #4CC97A  (HSL 150,55%,55%)  Y轴=+18
```

### 颜色深浅 = 重要性

| 等级 | 视觉 | 大小 | 发光 |
|------|------|------|------|
| S 级 | 最鲜艳 + 金色描边 #FFD700 | 2.0x | 3层 bloom |
| A 级 | 鲜艳标准色 | 1.5x | 1层 bloom |
| B 级 | 标准 | 1.0x | 微弱 |
| C 级 | 较低饱和 | 0.6x | 无 |
| D 级 | 半透明 | 0.35x | 无 |

### 树主干 — 神圣半透明翡翠效果

Three.js `meshPhysicalMaterial`:
- `transmission: 0.6`（透射 — 模糊玻璃）
- `thickness: 2.5`（折射深度）
- `ior: 1.45`（翡翠折射率）
- `clearcoat: 1.0`（光泽层）
- `opacity: 0.25`（浅色）/ `0.30`（深色）
- 内发光 pointLight + 金色顶光
- 呼吸动画: 4s 周期，缩放 ±2% + 透明度脉动

### 🌙/☀️ 深色/浅色模式

- 浅色「晨光森林」：白绿底色 #fafff7，柔和
- 深色「暗夜荧光森林」：深绿底 #052e16，荧光更强烈
- CSS Variables + `data-theme` 属性切换
- 深色模式下四主干颜色更鲜艳（+10% 明度/饱和度）

### ⭐ 侧边筛选器（5 个维度）

这是核心交互功能，必须实现：

```
┌─────────────────────────────────────┐
│ 🏷️ 属性筛选                         │
├─────────────────────────────────────┤
│                                     │
│ 一级分类 (模态)                      │
│ [📝文本] [🎨图片] [🎬视频] [🔧其他] │
│                                     │
│ 开源属性                             │
│ [闭源] [开源] [半开源]              │
│                                     │
│ 所属国家                             │
│ [美国] [中国] [欧洲]                │
│                                     │
│ 底层架构                             │
│ [Decoder-Only] [MoE混合专家]        │
│ [统一多模态原生] [Encoder-Decoder]   │
│ [Diffusion] [SSM/Mamba]             │
│                                     │
│ 核心技术                             │
│ [RLHF对齐] [超长上下文] [知识增强]   │
│ [视觉跨模态] [实时联网] [Agent原生]  │
│ [代码专项] [数学推理] [扩散生成]     │
│ [视频时序] [语音融合] [轻量化注意力] │
│                                     │
│ [重置筛选]  [显示/隐藏标签]          │
└─────────────────────────────────────┘
```

**筛选逻辑**：同维度内 OR，不同维度间 AND
- 选择 "文本 + 开源" → 显示文本类中开源的模型
- 选择 "美国 + MoE" → 显示美国的 MoE 模型
- 选择 "RLHF对齐 + 超长上下文" → 显示包含任一技术的模型

**筛选器样式**：
- 未选中：深色背景 #1e293b + 灰边框 #475569
- 选中：主干色填充 + 发光阴影
- 文本=蓝底, 图片=紫底, 视频=橙底, 其他=绿底
- 圆角胶囊形 (border-radius: 20px)

### 页面布局

```
┌──────────────────────────────────────────────────────────────┐
│  🌿 GlassPanel Header (半透明模糊)                           │
│  🌳 AI Evolution   [📝][🎨][🎬][🔧]    🌙/☀️              │
├──────────┬───────────────────────────────────┬───────────────┤
│ GlassPanel│                                  │ GlassPanel    │
│ 筛选器   │     3D 生命树 Canvas              │ EventCard     │
│ ┌──────┐ │   (React Three Fiber)             │ (悬停弹出)    │
│ │模态  │ │                                  │              │
│ │📝🎨🎬🔧│ │   四大主干互相缠绕               │              │
│ │      │ │   🔵蓝 🟣紫 🟠橙 🟢绿          │              │
│ │开源  │ │   S级金色光晕,C/D级如星空背景   │              │
│ │闭开源│ │   粒子飘浮,雾气弥漫              │              │
│ │      │ │                                  │              │
│ │国家  │ │                                  │              │
│ │美中欧│ │                                  │              │
│ │      │ │                                  │              │
│ │架构  │ │                                  │              │
│ │Decoder│ │                                 │              │
│ │MoE..│ │                                  │              │
│ │      │ │                                  │              │
│ │技术  │ │                                  │              │
│ │RLHF │ │                                  │              │
│ │上下文│ │                                  │              │
│ │...  │ │                                  │              │
│ └──────┘ │                                  │              │
├──────────┴───────────────────────────────────┴───────────────┤
│  🌿 GlassPanel 年轮时间轴                                    │
│  ⏮ ▶ ⏭  ●━━━━━━━━━━━●  0.5x 1x 2x 4x  2025.07           │
└──────────────────────────────────────────────────────────────┘
```

## 技术栈

- **Next.js 14** (App Router) + **TypeScript**
- **React Three Fiber** + **Drei** + **postprocessing**
- **GSAP** + **@react-spring/three**
- **Zustand** + **TanStack Query v5**
- **TailwindCSS** + CSS Variables
- **Lucide React** + **date-fns**
- **framer-motion**（UI 动画）

## 项目目录结构

```
frontend/
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx                    # 3D 生命树
│   │   ├── loading.tsx
│   │   └── globals.css
│   ├── components/
│   │   ├── tree/
│   │   │   ├── EvolutionTree.tsx       # 主场景（四大主干）
│   │   │   ├── TreeTrunk.tsx           # 半透明翡翠主干
│   │   │   ├── BranchNode.tsx          # 颜色深浅=重要性
│   │   │   ├── CrossLinks.tsx          # 5种关联连线
│   │   │   ├── ParticleField.tsx       # 神圣粒子
│   │   │   ├── ForestFog.tsx
│   │   │   ├── LODManager.tsx
│   │   │   └── CameraController.tsx
│   │   ├── ui/
│   │   │   ├── GlassPanel.tsx          # 半透明模糊面板
│   │   │   ├── LeafChip.tsx            # 叶片标签（筛选器用）
│   │   │   ├── VineDivider.tsx
│   │   │   ├── SacredGlow.tsx
│   │   │   ├── Button.tsx
│   │   │   └── SeedLoader.tsx
│   │   ├── layout/
│   │   │   ├── Header.tsx
│   │   │   ├── Sidebar.tsx            # ⭐ 五维筛选器（核心组件）
│   │   │   ├── Timeline.tsx
│   │   │   ├── ThemeToggle.tsx
│   │   │   └── FilterPanel.tsx
│   │   └── cards/
│   │       ├── EventCard.tsx           # 悬停详情（含属性标签）
│   │       └── EventCardMini.tsx       # 3D 场景内迷你卡
│   ├── hooks/
│   │   ├── useTheme.ts
│   │   ├── useTreeData.ts             # 数据获取 + WebSocket
│   │   ├── useFilter.ts               # ⭐ 筛选器逻辑
│   │   └── useNodeInteraction.ts
│   ├── store/
│   │   ├── treeStore.ts
│   │   ├── uiStore.ts                 # 含 filterState
│   │   └── themeStore.ts
│   ├── lib/
│   │   ├── colors.ts                  # ⭐ 颜色计算系统
│   │   ├── api.ts
│   │   └── utils.ts                   # cn() 工具
│   ├── types/
│   │   ├── event.ts                   # ⭐ 含属性标签的类型
│   │   ├── tree.ts
│   │   └── filter.ts                  # ⭐ 筛选器类型
│   └── styles/themes/
│       ├── light.css
│       └── dark.css
├── tailwind.config.ts
├── next.config.js
└── package.json
```

## 核心类型定义

```typescript
// types/event.ts

type Trunk = 'text' | 'image' | 'video' | 'other';
type OpenSource = 'closed' | 'open' | 'semi';
type Country = 'us' | 'china' | 'europe' | 'japan' | 'other';
type Architecture = 'Decoder-Only' | 'MoE混合专家' | '统一多模态原生' | 'Encoder-Decoder' | 'Diffusion' | 'SSM/Mamba' | 'other';
type CoreTech = 'RLHF对齐' | '超长上下文' | '知识增强' | '视觉跨模态' | '实时联网' | 'Agent原生' | '代码专项微调' | '数学推理增强' | '扩散生成' | '视频时序建模' | '语音原生融合' | '轻量化注意力';
type MilestoneLevel = 'S' | 'A' | 'B' | 'C' | 'D';

interface Event {
  id: string;
  title: string;
  summary: string;
  date: string;
  trunk: Trunk;                    // Level 1: 模态
  category: string;                // Level 2: 系列
  subcategory: string;
  open_source: OpenSource;         // Level 3: 属性
  country: Country;
  architecture: Architecture;
  core_techs: CoreTech[];
  importance: number;
  milestone_level: MilestoneLevel;
  position: [number, number, number];
  size: number;
  color: string;
  shape: string;
  is_new: boolean;
  company?: string;
  version?: string;
  related_count: number;
}

// types/filter.ts
interface FilterState {
  trunks: Trunk[];                 // 模态
  openSources: OpenSource[];       // 开源属性
  countries: Country[];            // 国家
  architectures: Architecture[];   // 架构
  coreTechs: CoreTech[];           // 核心技术
}
```

## 颜色计算系统

```typescript
// lib/colors.ts

export const TRUNK_COLORS = {
  text:   { base: '#4A90D9', name: '智慧蓝', glow: '#7AB4F0', hsl: [210, 55, 57] },
  image:  { base: '#9B6FD4', name: '意识紫', glow: '#C4A0F0', hsl: [275, 55, 60] },
  video:  { base: '#E8873A', name: '能量橙', glow: '#F0B070', hsl: [28, 72, 57] },
  other:  { base: '#4CC97A', name: '生命绿', glow: '#80E0A0', hsl: [150, 55, 55] },
};

export const TRUNK_Y_POSITION = { text: -18, image: -6, video: +6, other: +18 };

export const MILESTONE_STYLES = {
  S: { sizeMultiplier: 2.0,  glowColor: '#FFD700', bloomLayers: 3, satBoost: 20, lightBoost: 15, opacity: 1.0 },
  A: { sizeMultiplier: 1.5,  glowColor: null,      bloomLayers: 1, satBoost: 10, lightBoost: 5,  opacity: 1.0 },
  B: { sizeMultiplier: 1.0,  glowColor: null,      bloomLayers: 0, satBoost: 0,  lightBoost: 0,  opacity: 1.0 },
  C: { sizeMultiplier: 0.6,  glowColor: null,      bloomLayers: 0, satBoost: -15,lightBoost: -10,opacity: 0.8 },
  D: { sizeMultiplier: 0.35, glowColor: null,      bloomLayers: 0, satBoost: -30,lightBoost: -20,opacity: 0.4 },
};

// computeNodeColor(trunk, category, milestoneLevel, isDarkMode) → HSL string
// computeNodeSize(importance, milestoneLevel) → number
```

## 后端 API 对接

后端 `http://localhost:8000`：

```typescript
// GET /api/v1/tree?trunk=text&open=open&country=china
interface TreeResponse {
  nodes: Event[];
  connections: Connection[];
  generated_at: string;
}

// GET /api/v1/filters/options → 筛选器可选值列表
interface FilterOptions {
  trunk: string[];
  open_source: string[];
  country: string[];
  architecture: string[];
  core_techs: string[];
}
```

## 请生成

一次性生成所有核心文件，完整可运行，不用 TODO 省略：
1. 所有 TSX/TS 文件
2. CSS 主题文件（light.css + dark.css）
3. tailwind.config.ts
4. package.json（含所有依赖）
5. Sidebar.tsx — ⭐ 五维筛选器组件（核心！含 tag 点击高亮/取消、OR+AND 逻辑）
6. EvolutionTree.tsx — 四主干 3D 场景
7. BranchNode.tsx — 颜色深浅=重要性的节点
8. EventCard.tsx — 悬停详情卡（显示属性标签: 开源/国家/架构/技术）
9. colors.ts — 完整颜色计算系统
10. useFilter.ts — 筛选器 Hook
````

---

## 🔗 前后端联调提示词

````
我的 AI Evolution 项目前后端已搭建完成，请帮我联调对齐：

1. 启动后端: `cd backend && docker-compose up -d`
2. 启动前端: `cd frontend && pnpm dev`
3. 验证 API:
   - GET http://localhost:8000/api/v1/health
   - GET http://localhost:8000/api/v1/tree（应有种子数据）
   - GET http://localhost:8000/api/v1/filters/options（筛选器选项）
   - GET http://localhost:8000/api/v1/events?trunk=text&open=open（筛选测试）
4. 检查前端:
   - 四大主干颜色是否正确（蓝/紫/橙/绿）
   - 主题切换
   - 五维筛选器是否工作
   - 节点颜色深浅是否正确反映重要性
5. 修复问题：CORS、API_BASE_URL、数据格式、WebSocket URL
````

---

## 📦 快速启动

```bash
# 后端
cd backend && cp .env.example .env   # 编辑 OPENAI_API_KEY
docker-compose -f docker/docker-compose.yml up -d
docker-compose exec api alembic upgrade head
docker-compose exec api python scripts/seed_data.py

# 前端
cd frontend && cp .env.local.example .env.local
pnpm install && pnpm dev
```

---

## ⚠️ 注意事项

1. **OpenAI API Key**: 后端需要 `OPENAI_API_KEY` 用于 AI 分类和嵌入
2. **四模态**: text(蓝) / image(紫) / video(橙) / other(绿)
3. **颜色深浅**: S级最亮+金色光晕 → D级最暗+半透明
4. **筛选器**: 5 个维度（模态/开源/国家/架构/技术），同维度 OR，跨维度 AND
5. **端口**: 后端 8000 / 前端 3000 / DB 5432 / Redis 6379

---

*提示词版本: v3.0 | 模态驱动分类体系 | 2026-07-23*
