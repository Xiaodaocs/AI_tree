# 🌳 AI Evolution — 前后端搭建设计方案

> "看着 AI 长大" — 用 3D 生命树呈现 AI 从 ChatGPT 时刻至今的爆发式成长
> 
> ⚠️ **本文档已拆分为独立文档，请查阅以下最新版本**：
> - **[PROJECT_SPEC.md](./PROJECT_SPEC.md)** — 项目总体说明（v3.0，四主干）
> - **[总体数据分类和结构设计.md](./总体数据分类和结构设计.md)** — ⭐ 分类宪法（四主干 + 颜色系统 + 数据结构）
> - **[AI_Evolution_前端设计.md](./AI_Evolution_前端设计.md)** — 前端详细设计（v2.0）
> - **[AI_Evolution_后端设计.md](./AI_Evolution_后端设计.md)** — 后端详细设计
> - **[AI_Evolution_AI提示词.md](./AI_Evolution_AI提示词.md)** — 一次成型 AI 提示词（v2.0）

---

> 以下为早期版本的总体架构概览，具体内容请以上述文档为准。

---

## 一、总体架构总览

```
┌─────────────────────────────────────────────────────────────┐
│                    Frontend (Vercel)                         │
│  Next.js 14 + React Three Fiber + TailwindCSS              │
│  🌙/☀️ 深色/浅色 · 绿色主题 · 树形 UI 语言 · 神圣模糊风    │
└───────────────────────────┬─────────────────────────────────┘
                            │ HTTPS / REST / WebSocket
┌───────────────────────────▼─────────────────────────────────┐
│                   Backend (Docker)                            │
│  FastAPI + Celery + PostgreSQL + Redis                      │
│  定时爬虫（每周五 00:00）· AI 分析管线 · 3D 布局计算        │
└───────┬───────────────┬──────────────┬──────────────────────┘
        │               │              │
   ┌────▼────┐   ┌─────▼─────┐  ┌────▼────┐
   │ arXiv   │   │ HN/RSS    │  │ GitHub  │
   │ API     │   │ 聚合源    │  │ API     │
   └─────────┘   └───────────┘  └─────────┘
```

---

## 二、前端搭建设计

### 2.1 技术栈选型

| 层级 | 技术 | 版本 | 选型理由 |
|------|------|------|---------|
| 框架 | **Next.js 14** (App Router) | 14.x | SSR/SSG 混合、SEO 友好、API Routes 灵活 |
| 3D 渲染 | **React Three Fiber** + **Drei** | 最新 | Three.js React 封装，声明式 3D |
| 动画 | **GSAP** + **@react-spring/three** | 最新 | 生长动画、节点脉冲 |
| 后处理 | **postprocessing** (bloom, vignette) | 最新 | 神圣泛光效果 |
| 状态管理 | **Zustand** | 最新 | 轻量、无 boilerplate |
| 样式 | **TailwindCSS** + **CSS Variables** | 3.x | 主题切换、响应式 |
| 构建 | **Vite** (via Next.js 内置) | — | 快速 HMR |
| 图标 | **Lucide React** | 最新 | 树形主题图标集 |

### 2.2 项目目录结构

```
frontend/
├── src/
│   ├── app/                          # Next.js App Router
│   │   ├── layout.tsx                # 根布局（主题 Provider）
│   │   ├── page.tsx                  # 首页（3D 生命树）
│   │   ├── globals.css               # 全局 CSS + 主题变量
│   │   └── api/                      # 可选的 BFF 层
│   │
│   ├── components/
│   │   ├── tree/                     # 3D 树组件
│   │   │   ├── EvolutionTree.tsx     # 主 3D 场景
│   │   │   ├── TreeTrunk.tsx         # 三大主干（半透明模糊）
│   │   │   ├── BranchNode.tsx        # 事件节点（果实/枝丫）
│   │   │   ├── CrossLinks.tsx        # 跨主干关联连线
│   │   │   ├── GrowthAnimation.tsx   # 生长动画控制器
│   │   │   └── ParticleField.tsx     # 神圣粒子效果
│   │   │
│   │   ├── ui/                       # 通用 UI（树形设计语言）
│   │   │   ├── GlassPanel.tsx        # 🌿 核心：绿色半透模糊面板
│   │   │   ├── BarkButton.tsx        # 树皮纹理按钮
│   │   │   ├── LeafChip.tsx          # 叶片标签
│   │   │   ├── VineDivider.tsx       # 藤蔓分割线
│   │   │   ├── RingTimeline.tsx      # 年轮时间轴
│   │   │   └── SacredGlow.tsx        # 神圣光晕装饰
│   │   │
│   │   ├── layout/                   # 布局组件
│   │   │   ├── Header.tsx            # 树冠顶部栏
│   │   │   ├── Sidebar.tsx           # 侧边过滤器
│   │   │   ├── Timeline.tsx          # 底部时间滑块
│   │   │   └── ThemeToggle.tsx       # 🌙/☀️ 主题切换
│   │   │
│   │   └── cards/                    # 信息卡片
│   │       ├── EventCard.tsx         # 事件详情卡（悬停弹出）
│   │       ├── RelationCard.tsx      # 关联关系卡
│   │       └── StatsCard.tsx         # 统计数据卡
│   │
│   ├── hooks/
│   │   ├── useTreeData.ts            # 生命树数据获取
│   │   ├── useTheme.ts              # 主题切换 Hook
│   │   ├── useTimeline.ts           # 时间轴播放控制
│   │   └── useNodeInteraction.ts    # 节点交互（悬停/点击）
│   │
│   ├── store/
│   │   ├── treeStore.ts             # 树数据状态
│   │   ├── uiStore.ts              # UI 状态（过滤/选中）
│   │   └── themeStore.ts           # 主题状态
│   │
│   ├── lib/
│   │   ├── api.ts                   # API 客户端封装
│   │   ├── colors.ts               # 🎨 主题色系统
│   │   ├── constants.ts            # 常量配置
│   │   └── utils.ts                # 工具函数
│   │
│   ├── styles/
│   │   ├── themes/
│   │   │   ├── light.css           # ☀️ 浅色主题变量
│   │   │   └── dark.css            # 🌙 深色主题变量
│   │   ├── tree-effects.css        # 树形特效 CSS
│   │   └── sacred-glow.css         # 神圣光晕动画
│   │
│   └── types/
│       ├── event.ts                # 事件类型定义
│       ├── tree.ts                 # 树布局类型
│       └── api.ts                  # API 响应类型
│
├── public/
│   ├── textures/                   # 树皮、叶片纹理贴图
│   ├── models/                     # 可选的 3D 模型
│   └── fonts/                      # 衬线字体（自然感）
│
├── tailwind.config.ts
├── next.config.js
└── package.json
```

### 2.3 主题系统设计（深色/浅色 + 绿色主题）

#### 2.3.1 CSS 变量主题系统

```css
/* === styles/themes/light.css === */
:root[data-theme="light"] {
  /* 🌿 主色 — 森林绿渐变体系 */
  --color-primary-50:  #f0fdf4;
  --color-primary-100: #dcfce7;
  --color-primary-200: #bbf7d0;
  --color-primary-300: #86efac;
  --color-primary-400: #4ade80;   /* 主绿色 */
  --color-primary-500: #22c55e;   /* 核心绿 */
  --color-primary-600: #16a34a;
  --color-primary-700: #15803d;
  --color-primary-800: #166534;
  --color-primary-900: #14532d;

  /* 🌳 神圣光晕色 */
  --color-sacred-gold: #fbbf24;
  --color-sacred-glow: rgba(74, 222, 128, 0.3);

  /* 背景 — 柔和自然 */
  --bg-base:      #fafff7;
  --bg-surface:   rgba(255, 255, 255, 0.72);
  --bg-elevated:  rgba(240, 253, 244, 0.85);
  --bg-glass:     rgba(255, 255, 255, 0.45);

  /* 文字 */
  --text-primary:   #14532d;
  --text-secondary: #166534;
  --text-muted:     #6b7280;

  /* 树主干专属 */
  --trunk-fill:      rgba(22, 163, 74, 0.25);   /* 半透明绿 */
  --trunk-blur:      20px;                        /* 模糊程度 */
  --trunk-border:    rgba(74, 222, 128, 0.4);
  --trunk-glow:      0 0 40px rgba(74, 222, 128, 0.3);

  /* 三大主干颜色 */
  --trunk-llm:       rgba(59, 130, 246, 0.35);   /* 蓝 — 大模型 */
  --trunk-hardware:  rgba(249, 115, 22, 0.35);   /* 橙 — 硬件 */
  --trunk-product:   rgba(34, 197, 94, 0.35);    /* 绿 — 产品 */

  /* 阴影 & 环境 */
  --shadow-soft:    0 8px 32px rgba(20, 83, 45, 0.08);
  --shadow-glow:    0 0 60px rgba(74, 222, 128, 0.15);
  --ambient-fog:    rgba(240, 253, 244, 0.4);
}

/* === styles/themes/dark.css === */
:root[data-theme="dark"] {
  /* 🌙 深色森林 */
  --color-primary-400: #4ade80;
  --color-primary-500: #22c55e;
  --color-primary-600: #16a34a;

  /* 🌿 神圣光晕 — 更强烈 */
  --color-sacred-gold: #fcd34d;
  --color-sacred-glow: rgba(74, 222, 128, 0.5);

  /* 背景 — 深邃森林 */
  --bg-base:      #052e16;
  --bg-surface:   rgba(5, 46, 22, 0.85);
  --bg-elevated:  rgba(20, 83, 45, 0.75);
  --bg-glass:     rgba(5, 46, 22, 0.6);

  /* 文字 */
  --text-primary:   #dcfce7;
  --text-secondary: #bbf7d0;
  --text-muted:     #6ee7b7;

  /* 树主干 — 深色下更发光的半透明 */
  --trunk-fill:      rgba(34, 197, 94, 0.2);
  --trunk-blur:      24px;
  --trunk-border:    rgba(74, 222, 128, 0.5);
  --trunk-glow:      0 0 60px rgba(74, 222, 128, 0.5);

  /* 三大主干颜色 — 深色下更鲜艳 */
  --trunk-llm:       rgba(96, 165, 250, 0.4);
  --trunk-hardware:  rgba(251, 146, 60, 0.4);
  --trunk-product:   rgba(74, 222, 128, 0.4);

  /* 阴影 & 环境 */
  --shadow-soft:    0 8px 32px rgba(0, 0, 0, 0.3);
  --shadow-glow:    0 0 80px rgba(74, 222, 128, 0.3);
  --ambient-fog:    rgba(5, 46, 22, 0.6);
}
```

#### 2.3.2 核心 UI 组件 — `GlassPanel`（绿色半透模糊）

```tsx
// components/ui/GlassPanel.tsx
interface GlassPanelProps {
  children: React.ReactNode;
  variant?: 'trunk' | 'leaf' | 'bark';  // 树的不同部位
  sacred?: boolean;                       // 启用神圣光晕
  className?: string;
}

export function GlassPanel({ 
  children, variant = 'trunk', sacred, className 
}: GlassPanelProps) {
  return (
    <div className={cn(
      // 核心：半透明 + 模糊
      'backdrop-blur-xl border rounded-2xl',
      'transition-all duration-500',
      
      // 根据变体选择样式
      variant === 'trunk' && [
        'bg-[var(--trunk-fill)]',
        'border-[var(--trunk-border)]',
        'shadow-[var(--trunk-glow)]',
        sacred && 'sacred-pulse',  // 神圣脉冲动画
      ],
      
      variant === 'leaf' && [
        'bg-[var(--bg-glass)]',
        'border-[var(--color-primary-300)]/30',
        'rounded-[2rem]',          // 叶片圆角
      ],

      variant === 'bark' && [
        'bg-[var(--bg-elevated)]',
        'border-[var(--color-primary-700)]/20',
        'texture-bark',            // 树皮纹理
      ],
      
      className
    )}>
      {sacred && <SacredGlow />}
      {children}
    </div>
  );
}
```

#### 2.3.3 3D 树主干 — 神圣半透明模糊效果

```tsx
// components/tree/TreeTrunk.tsx — 关键渲染逻辑
function TreeTrunk({ trunk, color, position }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const { theme } = useTheme();
  
  return (
    <mesh ref={meshRef} position={position}>
      {/* 树干几何 — 有机的不规则管状 */}
      <tubeGeometry args={[curve, 64, radius, 16, false]} />
      
      {/* 核心材质：半透明 + 绿色 + 内部发光 */}
      <meshPhysicalMaterial
        color={color}
        transparent
        opacity={theme === 'dark' ? 0.35 : 0.25}
        roughness={0.2}
        metalness={0.1}
        transmission={0.6}         // 透射 — 产生模糊玻璃感
        thickness={2.0}            // 厚度 — 折射深度
        ior={1.5}                  // 折射率
        clearcoat={1.0}            // 清漆层 — 表面光泽
        clearcoatRoughness={0.1}
        envMapIntensity={1.5}
      />
      
      {/* 内发光 — 神圣感关键 */}
      <pointLight 
        color={color} 
        intensity={theme === 'dark' ? 2 : 1} 
        distance={8} 
      />
    </mesh>
  );
}
```

#### 2.3.4 神圣感效果系统

```css
/* === styles/sacred-glow.css === */

/* 神圣脉冲 — 树干缓慢呼吸光晕 */
@keyframes sacred-pulse {
  0%, 100% {
    box-shadow: 
      0 0 20px rgba(74, 222, 128, 0.2),
      0 0 60px rgba(74, 222, 128, 0.1),
      inset 0 0 30px rgba(74, 222, 128, 0.05);
  }
  50% {
    box-shadow: 
      0 0 40px rgba(74, 222, 128, 0.4),
      0 0 100px rgba(74, 222, 128, 0.2),
      inset 0 0 50px rgba(74, 222, 128, 0.1);
  }
}

.sacred-pulse {
  animation: sacred-pulse 4s ease-in-out infinite;
}

/* 光斑散落 — 树冠光斑 */
@keyframes light-dapple {
  0%, 100% { opacity: 0.3; transform: scale(1); }
  50%      { opacity: 0.7; transform: scale(1.2); }
}

/* 树形分形边框 */
.tree-border {
  border-image: url('/textures/bark-border.png') 12 round;
  border-width: 3px;
}

/* 年轮背景纹理 */
.ring-pattern {
  background: 
    radial-gradient(circle at center,
      transparent 30%,
      var(--color-primary-900) / 0.03 31%,
      transparent 32%,
      transparent 45%,
      var(--color-primary-900) / 0.03 46%,
      transparent 47%
    );
}
```

### 2.4 页面布局设计（树形 UI 语言）

```
┌──────────────────────────────────────────────────────────────┐
│  🌿 GLASS PANEL — Header (半透明模糊)                        │
│  ┌──────────────────────────────────────────────────────────┐│
│  │ 🌳 AI Evolution      [🧠] [🤖] [📦]     🌙/☀️         ││
│  │ 看着 AI 长大          过滤器切换        主题切换         ││
│  └──────────────────────────────────────────────────────────┘│
├──────────┬───────────────────────────────────┬───────────────┤
│ GLASS    │                                   │ GLASS         │
│ PANEL    │      3D 生命树主场景              │ PANEL         │
│ ┌──────┐ │    （Three.js Canvas）            │ ┌───────────┐ │
│ │🧠大模型│ │                                   │ │ 事件详情  │ │
│ │🤖硬件 │ │    🌿 三大主干互相缠绕             │ │ 关联链路  │ │
│ │📦产品 │ │    🌿 节点如枝头果实               │ │ 悬停弹出  │ │
│ │      │ │    🌿 金色光斑散落                  │ │           │ │
│ │时间范围│ │    🌿 神圣感泛光                   │ │           │ │
│ │────── │ │                                   │ │           │ │
│ │2023─ │ │                                   │ │           │ │
│ │2026  │ │                                   │ │           │ │
│ └──────┘ │                                   │ └───────────┘ │
├──────────┴───────────────────────────────────┴───────────────┤
│  GLASS PANEL — 年轮时间轴（环形进度条 + 播放控制）            │
│  ◀◀  ▶  ▶▶   ●━━━━━━━━━━━━━━━━━━━━●   速度: 1x             │
│  2023.03                          2026.07                    │
└──────────────────────────────────────────────────────────────┘
```

### 2.5 主题切换逻辑

```typescript
// hooks/useTheme.ts
type Theme = 'light' | 'dark';

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => {
    // 优先读取系统偏好
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('theme') as Theme;
      if (stored) return stored;
      return window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark' : 'light';
    }
    return 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggle = () => setTheme(prev => 
    prev === 'light' ? 'dark' : 'light'
  );

  return { theme, toggle };
}
```

---

## 三、后端搭建设计

### 3.1 技术栈选型

| 层级 | 技术 | 选型理由 |
|------|------|---------|
| Web 框架 | **FastAPI** | 异步高性能、自动 OpenAPI 文档 |
| 任务调度 | **Celery + Celery Beat** | 分布式定时任务、每周五触发 |
| 消息队列 | **Redis** | Celery Broker + 缓存 |
| 数据库 | **PostgreSQL 15 + pgvector** | JSONB + 向量搜索 |
| ORM | **SQLAlchemy 2.0** (async) | 异步支持、类型安全 |
| 爬虫引擎 | **httpx + feedparser + Playwright** | 三级抓取策略 |
| AI 分析 | **OpenAI API / 本地 LLM** | 分类、评分、关联发现 |
| 容器化 | **Docker Compose** | 一键部署 |

### 3.2 项目目录结构

```
backend/
├── app/
│   ├── main.py                       # FastAPI 入口
│   ├── config.py                     # 配置管理（环境变量）
│   ├── database.py                   # 数据库连接
│   │
│   ├── models/                       # SQLAlchemy 模型
│   │   ├── event.py                  # 事件模型
│   │   ├── connection.py             # 关联关系模型
│   │   └── crawl_log.py             # 爬虫日志模型
│   │
│   ├── schemas/                      # Pydantic 模型
│   │   ├── event.py                  # 事件 Schema
│   │   ├── tree.py                   # 树布局 Schema
│   │   └── api.py                    # API 响应 Schema
│   │
│   ├── api/                          # 路由
│   │   ├── events.py                 # 事件 CRUD
│   │   ├── tree.py                   # 3D 树数据
│   │   ├── timeline.py              # 时间轴
│   │   └── admin.py                 # 管理端点
│   │
│   ├── crawlers/                     # 🕷️ 爬虫模块
│   │   ├── base.py                  # 爬虫基类
│   │   ├── scheduler.py             # ⏰ 定时调度器
│   │   ├── sources/                 # 数据源实现
│   │   │   ├── arxiv_crawler.py     # arXiv API
│   │   │   ├── hackernews.py        # Hacker News API
│   │   │   ├── rss_aggregator.py    # RSS 聚合（官方博客）
│   │   │   ├── github_trending.py   # GitHub Trending
│   │   │   ├── chinese_media.py     # 中文媒体（机器之心/36Kr）
│   │   │   └── papers_with_code.py  # Papers With Code
│   │   ├── middleware/              # 爬虫中间件
│   │   │   ├── rate_limiter.py      # 速率限制
│   │   │   ├── retry.py            # 重试策略
│   │   │   └── proxy.py            # 代理轮换
│   │   └── pipeline.py             # 数据处理管线
│   │
│   ├── analysis/                     # 🧠 AI 分析层
│   │   ├── classifier.py            # 主干/类别分类
│   │   ├── scorer.py               # 重要性评分
│   │   ├── correlator.py           # 关联关系发现
│   │   ├── embedder.py             # 文本向量化
│   │   └── layout_engine.py        # 3D 树形布局算法
│   │
│   ├── services/                     # 业务逻辑
│   │   ├── event_service.py         # 事件服务
│   │   ├── tree_service.py          # 树布局服务
│   │   └── crawl_service.py         # 爬虫编排服务
│   │
│   └── tasks/                        # Celery 任务
│       ├── crawl_task.py            # 爬虫任务
│       ├── analysis_task.py         # 分析任务
│       └── layout_task.py           # 布局重算任务
│
├── migrations/                       # Alembic 数据库迁移
├── tests/
│   ├── test_crawlers/               # 爬虫测试
│   ├── test_api/                    # API 测试
│   └── test_analysis/              # 分析测试
├── docker-compose.yml
├── Dockerfile
├── requirements.txt
└── .env.example
```

### 3.3 定时爬虫系统设计

#### 3.3.1 调度器设计（每周五凌晨执行）

```python
# app/crawlers/scheduler.py
from celery import Celery
from celery.schedules import crontab

celery_app = Celery('ai_evolution')

# ⏰ 每周五凌晨 00:00 执行全量爬取
celery_app.conf.beat_schedule = {
    'weekly-full-crawl': {
        'task': 'app.tasks.crawl_task.run_weekly_crawl',
        'schedule': crontab(
            hour=0,          # 凌晨 0 点
            minute=0,
            day_of_week=5,   # 周五 (0=Sunday, 5=Friday)
        ),
    },
    # 可选：每日轻量增量爬取（仅抓高优先级源）
    'daily-incremental-crawl': {
        'task': 'app.tasks.crawl_task.run_daily_crawl',
        'schedule': crontab(hour=6, minute=30),  # 每天 6:30
    },
}
```

#### 3.3.2 爬虫编排流程

```python
# app/tasks/crawl_task.py
@celery_app.task(bind=True, max_retries=3)
def run_weekly_crawl(self):
    """每周五凌晨的全量爬取任务"""
    crawl_id = uuid4()
    log.info(f"🌿 Starting weekly crawl: {crawl_id}")
    
    try:
        # Phase 1: 并行爬取所有数据源
        raw_items = []
        
        # 第一梯队（必须）—— 并行执行
        tier1_results = parallel_crawl([
            ArxivCrawler(),           # arXiv API
            HackerNewsCrawler(),      # HN API
            RSSAggregator([           # 官方博客 RSS
                'https://openai.com/blog/rss.xml',
                'https://deepmind.google/blog/rss.xml',
                'https://www.anthropic.com/rss.xml',
                'https://ai.meta.com/blog/rss/',
            ]),
            PapersWithCodeCrawler(),  # PwC API
        ])
        raw_items.extend(tier1_results)
        
        # 第二梯队（重要）—— 并行执行
        tier2_results = parallel_crawl([
            GitHubTrendingCrawler(),
            ChineseMediaCrawler(),     # 机器之心 + 36Kr
            NVIDIA BlogCrawler(),
            HuggingFaceCrawler(),
        ])
        raw_items.extend(tier2_results)
        
        # Phase 2: 去重 + 清洗
        cleaned_items = deduplicate(raw_items)
        
        # Phase 3: AI 分析（分类 + 评分 + 关联）
        analyzed_items = run_analysis_chain(cleaned_items)
        
        # Phase 4: 入库
        saved_events = bulk_save(analyzed_items)
        
        # Phase 5: 重算 3D 树布局
        recalculate_tree_layout.delay()
        
        # Phase 6: 通知前端更新
        notify_frontend_update(saved_events)
        
        return {
            'crawl_id': crawl_id,
            'total_crawled': len(raw_items),
            'after_dedup': len(cleaned_items),
            'saved': len(saved_events),
        }
        
    except Exception as exc:
        log.error(f"Weekly crawl failed: {exc}")
        self.retry(exc=exc, countdown=3600)  # 1小时后重试
```

#### 3.3.3 爬虫基类与三级抓取策略

```python
# app/crawlers/base.py
from abc import ABC, abstractmethod
from enum import Enum

class CrawlStrategy(Enum):
    API = "api"           # 官方 API — 最可靠
    RSS = "rss"           # RSS 订阅 — 稳定
    WEB = "web"           # 网页抓取 — 需反爬处理

class BaseCrawler(ABC):
    """爬虫基类 — 所有数据源继承此类"""
    
    name: str
    strategy: CrawlStrategy
    rate_limit: int = 60      # 每分钟请求数
    priority: int = 1          # 1-3 梯队
    
    @abstractmethod
    async def fetch(self, since: datetime) -> list[RawItem]:
        """抓取原始数据"""
        ...
    
    @abstractmethod
    def parse(self, raw: Any) -> ParsedItem:
        """解析为统一格式"""
        ...
    
    async def crawl(self, since: datetime) -> list[ParsedItem]:
        """执行完整爬取流程"""
        raw_data = await self.fetch(since)
        return [self.parse(item) for item in raw_data]


# app/crawlers/sources/arxiv_crawler.py
class ArxivCrawler(BaseCrawler):
    name = "arxiv"
    strategy = CrawlStrategy.API
    
    CATEGORIES = ['cs.AI', 'cs.LG', 'cs.CL', 'cs.RO', 'cs.CV']
    
    async def fetch(self, since: datetime) -> list[RawItem]:
        # arXiv 官方 API — 无需反爬
        async with httpx.AsyncClient() as client:
            query = " OR ".join(f"cat:{cat}" for cat in self.CATEGORIES)
            response = await client.get(
                "http://export.arxiv.org/api/query",
                params={
                    "search_query": query,
                    "start": 0,
                    "max_results": 200,
                    "sortBy": "submittedDate",
                    "sortOrder": "descending",
                }
            )
        return self._parse_arxiv_response(response.text)
    
    def parse(self, raw: ArxivEntry) -> ParsedItem:
        return ParsedItem(
            title=raw.title,
            summary=raw.summary,
            source="arxiv",
            url=raw.id,
            date=raw.published,
            authors=raw.authors,
            tags=raw.categories,
            content_type="paper",
        )


# app/crawlers/sources/rss_aggregator.py
class RSSAggregator(BaseCrawler):
    strategy = CrawlStrategy.RSS
    
    def __init__(self, feed_urls: list[str]):
        self.feeds = feed_urls
    
    async def fetch(self, since: datetime) -> list[RawItem]:
        results = []
        async with httpx.AsyncClient() as client:
            for url in self.feeds:
                resp = await client.get(url)
                feed = feedparser.parse(resp.text)
                for entry in feed.entries:
                    pub_date = parse_date(entry.published)
                    if pub_date > since:
                        results.append(entry)
        return results


# app/crawlers/sources/chinese_media.py  
class ChineseMediaCrawler(BaseCrawler):
    """中文媒体 — 需要反爬处理"""
    strategy = CrawlStrategy.WEB
    
    async def fetch(self, since: datetime) -> list[RawItem]:
        # 策略：RSS 优先 → httpx + 延迟 → Playwright 降级
        items = []
        
        # 1. 尝试 RSS
        for source in self.RSS_FEEDS:
            try:
                items.extend(await self._fetch_rss(source))
            except Exception:
                pass
        
        # 2. RSS 失败则降级到 httpx + 随机延迟
        if not items:
            for url in self.WEB_URLS:
                await asyncio.sleep(random.uniform(1.0, 3.0))
                try:
                    items.extend(await self._fetch_web(url))
                except Exception:
                    pass
        
        # 3. 最终降级 Playwright
        if not items:
            items = await self._fetch_playwright()
        
        return items
```

### 3.4 AI 分析管线

```python
# app/analysis/pipeline.py
class AnalysisPipeline:
    """AI 分析管线：分类 → 评分 → 关联发现"""
    
    def __init__(self, llm_client):
        self.llm = llm_client
    
    async def process(self, items: list[ParsedItem]) -> list[EnrichedEvent]:
        results = []
        
        for item in items:
            # Step 1: 分类 — 分配到哪个主干/子类别
            trunk, category, subcategory = await self.classify(item)
            
            # Step 2: 评分 — 重要性 1-10
            importance, sentiment, milestone_level = await self.score(item)
            
            # Step 3: 向量化 — 用于相似度计算
            embedding = await self.embed(item)
            
            event = EnrichedEvent(
                **item.dict(),
                trunk=trunk,
                category=category,
                subcategory=subcategory,
                importance=importance,
                sentiment=sentiment,
                milestone_level=milestone_level,
                embedding=embedding,
            )
            results.append(event)
        
        # Step 4: 关联发现 — 基于向量相似度 + LLM 判断
        connections = await self.find_connections(results)
        
        return results, connections
    
    async def classify(self, item: ParsedItem) -> tuple[str, str, str]:
        """LLM 分类：判断属于哪个主干/子类别"""
        prompt = f"""
        分析以下 AI 领域事件，分类到对应的主干和子类别：
        
        标题: {item.title}
        摘要: {item.summary}
        
        三大主干：
        - llm: 大模型/算法（GPT, LLaMA, Claude, Transformer, RLHF...）
        - hardware: 硬件/具身智能（芯片, 机器人, 端侧AI...）
        - product: 产品/应用（ChatGPT, Cursor, Midjourney...）
        
        返回 JSON: {{"trunk": "...", "category": "...", "subcategory": "..."}}
        """
        response = await self.llm.chat(prompt, response_format={"type": "json_object"})
        return parse_classification(response)
    
    async def find_connections(self, events: list[EnrichedEvent]) -> list[Connection]:
        """发现跨主干关联关系"""
        # 1. 向量相似度筛选候选对
        candidates = find_similar_pairs(events, threshold=0.75)
        
        # 2. LLM 判断真实关联性
        confirmed = []
        for event_a, event_b, similarity in candidates:
            relation = await self.llm.classify_relation(event_a, event_b)
            if relation.is_related:
                confirmed.append(Connection(
                    source_id=event_a.id,
                    target_id=event_b.id,
                    type=relation.type,        # tech_support/demand_driven/...
                    strength=relation.strength,
                ))
        
        return confirmed
```

### 3.5 3D 树形布局算法

```python
# app/analysis/layout_engine.py
class TreeLayoutEngine:
    """计算 3D 生命树布局坐标"""
    
    def compute(self, events: list[EnrichedEvent]) -> TreeLayout:
        nodes = []
        
        for event in events:
            # X 轴：时间 → 位置
            x = self.time_to_x(event.date)
            
            # Y 轴：主干 → 位置
            y = self.trunk_to_y(event.trunk)
            # 子类别在主干附近偏移
            y += self.category_offset(event.category)
            
            # Z 轴：重要性 → 高度
            z = self.importance_to_z(event.importance)
            
            # 树形分叉偏移 — 避免重叠
            x, y = self.apply_branch_spread(x, y, event)
            
            nodes.append(TreeNode(
                id=event.id,
                position=(x, y, z),
                size=self.importance_to_size(event.importance),
                color=self.trunk_to_color(event.trunk),
                shape=self.type_to_shape(event.content_type),
            ))
        
        # Force-directed 微调 — 避免节点重叠
        nodes = self.force_directed_relaxation(nodes)
        
        return TreeLayout(
            nodes=nodes,
            connections=self.build_connections(events),
            generated_at=datetime.utcnow(),
        )
    
    def trunk_to_y(self, trunk: str) -> float:
        """三大主干的 Y 轴基位"""
        return {
            'llm': -15.0,       # 后方
            'product': 0.0,     # 中间
            'hardware': 15.0,   # 前方
        }[trunk]
    
    def time_to_x(self, date: datetime) -> float:
        """时间 → X 轴坐标"""
        start = datetime(2023, 3, 1)
        end = datetime(2026, 12, 31)
        total_span = (end - start).days
        elapsed = (date - start).days
        return (elapsed / total_span) * 100  # 0 → 100
```

### 3.6 数据库设计

```sql
-- events 表
CREATE TABLE events (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title           TEXT NOT NULL,
    summary         TEXT,
    date            DATE NOT NULL,
    source          VARCHAR(100) NOT NULL,
    url             TEXT,
    
    -- 主干维度
    trunk           VARCHAR(20) NOT NULL CHECK (trunk IN ('llm', 'hardware', 'product')),
    category        VARCHAR(50),
    subcategory     VARCHAR(50),
    
    -- 评分
    importance      DECIMAL(3,2) CHECK (importance BETWEEN 1 AND 10),
    sentiment       DECIMAL(3,2) CHECK (sentiment BETWEEN -1 AND 1),
    milestone_level CHAR(1) CHECK (milestone_level IN ('S', 'A', 'B', 'C', 'D')),
    
    -- 向量 & 元数据
    embedding       vector(1536),        -- pgvector 扩展
    tags            TEXT[],
    metadata        JSONB,               -- 灵活扩展字段
    
    -- 3D 布局
    position_x      DECIMAL(8,4),
    position_y      DECIMAL(8,4),
    position_z      DECIMAL(8,4),
    node_size       DECIMAL(4,2),
    
    -- 时间戳
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW(),
    crawl_id        UUID                 -- 关联到爬虫批次
);

-- 关联关系表
CREATE TABLE connections (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_event_id UUID REFERENCES events(id) ON DELETE CASCADE,
    target_event_id UUID REFERENCES events(id) ON DELETE CASCADE,
    relation_type   VARCHAR(30) NOT NULL,  -- tech_support/demand_driven/...
    strength        DECIMAL(3,2) CHECK (strength BETWEEN 0 AND 1),
    metadata        JSONB,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(source_event_id, target_event_id)
);

-- 爬虫日志表
CREATE TABLE crawl_logs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    crawl_type      VARCHAR(20) NOT NULL,  -- weekly/daily/manual
    started_at      TIMESTAMPTZ NOT NULL,
    finished_at     TIMESTAMPTZ,
    status          VARCHAR(20) DEFAULT 'running',  -- running/success/failed
    total_crawled   INT DEFAULT 0,
    after_dedup     INT DEFAULT 0,
    saved_count     INT DEFAULT 0,
    error_log       JSONB,
    
    CHECK (status IN ('running', 'success', 'failed'))
);

-- 索引
CREATE INDEX idx_events_trunk ON events(trunk);
CREATE INDEX idx_events_date ON events(date DESC);
CREATE INDEX idx_events_importance ON events(importance DESC);
CREATE INDEX idx_events_embedding ON events USING ivfflat (embedding vector_cosine_ops);
CREATE INDEX idx_connections_source ON connections(source_event_id);
CREATE INDEX idx_connections_target ON connections(target_event_id);
```

### 3.7 API 设计（对接前端）

```python
# app/api/tree.py
from fastapi import APIRouter, Query
from datetime import date

router = APIRouter(prefix="/api")

@router.get("/tree", response_model=TreeResponse)
async def get_tree(
    trunk: Optional[str] = Query(None, enum=["llm", "hardware", "product"]),
    min_importance: float = Query(1.0, ge=1.0, le=10.0),
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    limit: int = Query(500, le=1000),
):
    """
    获取 3D 生命树完整布局数据
    前端拿到后直接渲染 Three.js 场景
    """
    tree_data = await tree_service.get_layout(
        trunk_filter=trunk,
        min_importance=min_importance,
        date_range=(start_date, end_date),
        limit=limit,
    )
    return TreeResponse(
        success=True,
        data=tree_data,
        meta={
            "total_nodes": len(tree_data.nodes),
            "total_connections": len(tree_data.connections),
            "last_updated": tree_data.generated_at,
        }
    )

@router.get("/events/{event_id}", response_model=EventDetailResponse)
async def get_event_detail(event_id: UUID):
    """获取事件详情 + 关联事件（悬停卡片用）"""
    event = await event_service.get_by_id(event_id)
    related = await event_service.get_related(event_id)
    return EventDetailResponse(
        success=True,
        data={"event": event, "related_events": related}
    )

@router.get("/timeline", response_model=TimelineResponse)
async def get_timeline():
    """时间轴数据 — 按月份聚合事件数量"""
    return await tree_service.get_timeline()

@router.post("/admin/trigger-crawl")
async def trigger_crawl(
    crawl_type: str = Query("manual", enum=["weekly", "daily", "manual"]),
):
    """手动触发爬虫（管理用）"""
    task = run_weekly_crawl.delay() if crawl_type == "weekly" else run_daily_crawl.delay()
    return {"success": True, "task_id": task.id}
```

### 3.8 Docker Compose 部署配置

```yaml
# docker-compose.yml
version: '3.9'

services:
  # FastAPI 后端
  api:
    build: .
    ports:
      - "8000:8000"
    environment:
      - DATABASE_URL=postgresql+asyncpg://user:pass@db:5432/ai_evolution
      - REDIS_URL=redis://redis:6379/0
      - OPENAI_API_KEY=${OPENAI_API_KEY}
    depends_on:
      - db
      - redis
    volumes:
      - ./data:/app/data

  # Celery Worker — 执行爬虫 & 分析任务
  celery-worker:
    build: .
    command: celery -A app.crawlers.scheduler worker --loglevel=info --concurrency=4
    environment:
      - DATABASE_URL=postgresql+asyncpg://user:pass@db:5432/ai_evolution
      - REDIS_URL=redis://redis:6379/0
      - OPENAI_API_KEY=${OPENAI_API_KEY}
    depends_on:
      - db
      - redis

  # Celery Beat — 定时调度器（每周五触发）
  celery-beat:
    build: .
    command: celery -A app.crawlers.scheduler beat --loglevel=info
    environment:
      - REDIS_URL=redis://redis:6379/0
    depends_on:
      - redis

  # PostgreSQL + pgvector
  db:
    image: pgvector/pgvector:pg15
    environment:
      POSTGRES_USER: user
      POSTGRES_PASSWORD: pass
      POSTGRES_DB: ai_evolution
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data

  # Redis — 消息队列 + 缓存
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

volumes:
  pgdata:
```

---

## 四、前后端对接设计

### 4.1 数据流全景

```
每周五 00:00                          前端请求
    │                                    │
    ▼                                    ▼
┌─────────┐    ┌──────────┐    ┌─────────────┐    ┌─────────┐
│ Celery  │───▶│ 爬虫管线 │───▶│ AI 分析管线│───▶│ Postgres│
│ Beat    │    │ 并行抓取 │    │ 分类+评分  │    │  + 向量 │
└─────────┘    └──────────┘    │ 关联发现   │    └────┬────┘
                                └──────────┘         │
                                                     │
                    ◀───── JSON 响应 ───────────────┘
                                │
                    ┌───────────▼───────────┐
                    │  GET /api/tree        │  ← 主数据
                    │  GET /api/events/:id  │  ← 悬停详情
                    │  GET /api/timeline    │  ← 时间轴
                    │  WS  /ws/tree         │  ← 实时更新
                    └───────────┬───────────┘
                                │
                    ┌───────────▼───────────┐
                    │   React Three Fiber   │
                    │   3D 生命树渲染       │
                    └───────────────────────┘
```

### 4.2 API 响应格式（统一 Shell）

```typescript
// types/api.ts

// 统一响应外壳
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  meta?: {
    total: number;
    page?: number;
    limit?: number;
    last_updated?: string;
  };
}

// 树布局响应 — 前端直接渲染用
interface TreeResponse {
  nodes: TreeNode[];
  connections: Connection[];
  generated_at: string;
}

interface TreeNode {
  id: string;
  title: string;
  date: string;
  trunk: 'llm' | 'hardware' | 'product';
  category: string;
  importance: number;
  milestone_level: 'S' | 'A' | 'B' | 'C' | 'D';
  
  // 3D 坐标 — 后端已计算好
  position: [number, number, number];  // [x, y, z]
  size: number;
  color: string;
  shape: 'sphere' | 'cube' | 'octahedron' | 'diamond';
  
  // 交互用
  summary: string;
  url: string;
  tags: string[];
  isNew: boolean;           // 本周新增 → 脉冲动画
  relatedCount: number;     // 关联数量
}

interface Connection {
  source_id: string;
  target_id: string;
  type: 'tech_support' | 'demand_driven' | 'co_evolution' | 'competition' | 'derivation';
  strength: number;         // 0-1 → 线粗细
  color: string;            // 后端已配色
}
```

### 4.3 前端数据获取 Hook

```typescript
// hooks/useTreeData.ts
export function useTreeData(filters: TreeFilters) {
  const [data, setData] = useState<TreeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    async function fetchTree() {
      try {
        setLoading(true);
        const params = new URLSearchParams({
          trunk: filters.trunk || '',
          min_importance: String(filters.minImportance || 1),
          start_date: filters.startDate || '',
          end_date: filters.endDate || '',
        });
        
        const response = await fetch(`/api/tree?${params}`);
        const json: ApiResponse<TreeResponse> = await response.json();
        
        if (!json.success) throw new Error(json.error);
        setData(json.data!);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load');
      } finally {
        setLoading(false);
      }
    }
    
    fetchTree();
  }, [filters]);
  
  // WebSocket 实时更新 — 新节点生长动画
  useEffect(() => {
    const ws = new WebSocket(`ws://${location.host}/ws/tree`);
    ws.onmessage = (event) => {
      const update = JSON.parse(event.data);
      if (update.type === 'new_nodes') {
        setData(prev => prev ? {
          ...prev,
          nodes: [...prev.nodes, ...update.nodes],
        } : null);
      }
    };
    return () => ws.close();
  }, []);
  
  return { data, loading, error };
}
```

### 4.4 爬虫结果 → 前端对接总结

| 爬虫产出 | 处理环节 | 前端消费 |
|----------|---------|----------|
| 原始文章/论文 | 去重 + 清洗 | — |
| 统一格式 ParsedItem | AI 分类 (trunk/category) | 过滤器选项 |
| 重要性评分 | 1-10 分 + S/A/B/C/D | 节点大小 + 高度 |
| 向量 embedding | 相似度计算 → 关联发现 | 跨主干连线 |
| 3D 布局坐标 | 力导向算法微调 | Three.js 渲染位置 |
| 新增标记 | `isNew: true` | 脉冲动画 3 秒 |
| 关联类型 | tech_support 等 5 种 | 连线颜色/线型 |

---

## 五、关键设计亮点总结

### 🎨 前端设计亮点

| 特性 | 实现方式 | 效果 |
|------|---------|------|
| **神圣半透明模糊** | `meshPhysicalMaterial` + transmission + clearcoat | 树干如翡翠般通透发光 |
| **深色/浅色切换** | CSS Variables + `data-theme` 属性 | 一键切换，所有组件自适应 |
| **绿色主题体系** | 10 级绿色梯度 + 金辉光辅助色 | 森林自然感 |
| **树形 UI 语言** | 树皮按钮、叶片标签、藤蔓分割线、年轮时间轴 | 全站统一视觉隐喻 |
| **神圣感氛围** | 泛光后处理 + 粒子光斑 + 脉冲动画 | 令人敬畏的生命感 |

### 🕷️ 后端设计亮点

| 特性 | 实现方式 | 效果 |
|------|---------|------|
| **周五定时爬取** | Celery Beat + crontab | 自动化运维 |
| **三级降级策略** | API → RSS → httpx → Playwright | 最大化数据获取率 |
| **AI 全链路分析** | LLM 分类 → 评分 → 向量关联 | 智能理解内容 |
| **预计算 3D 布局** | 后端计算坐标 → 前端直接渲染 | 前端零计算负担 |
| **增量更新** | WebSocket 推送新节点 → 生长动画 | 实时感 + WOW 效应 |

---

*文档版本: v1.0 | 创建时间: 2026-07-23 | 作者: AI Evolution 设计团队*
