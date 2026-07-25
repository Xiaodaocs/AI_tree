# 🕷️ AI Evolution — 后端完整设计方案

> **核心职责**: 定时爬取 AI 领域信息 → AI 分析 → 3D 布局计算 → API 供前端渲染
> 
> ⚠️ **分类体系已更新为四主干**: 🧠大模型(llm) · 🤖Agent(agent) · ⚙️硬件(hardware) · 📦产品(product)
> 详见 **[总体数据分类和结构设计.md](./总体数据分类和结构设计.md)**

---

## 一、后端架构总览

### 1.1 系统架构图

```
┌──────────────────────────────────────────────────────────────────────┐
│                          客户端 (Frontend)                            │
│                    Next.js + React Three Fiber                       │
└──────────────┬───────────────────────────┬───────────────────────────┘
               │ REST API                  │ WebSocket
               │                           │
┌──────────────▼───────────────────────────▼───────────────────────────┐
│                         FastAPI 网关层                                │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────────┐    │
│  │ 事件 API │  │ 树布局   │  │ 时间轴   │  │ WebSocket 推送   │    │
│  │ /events  │  │ /tree    │  │ /timeline│  │ /ws/tree         │    │
│  └──────────┘  └──────────┘  └──────────┘  └──────────────────┘    │
└──────────────────────────────┬───────────────────────────────────────┘
                               │
┌──────────────────────────────▼───────────────────────────────────────┐
│                          业务服务层                                   │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────────────────┐    │
│  │ EventService │  │ TreeService  │  │ CrawlOrchestrator      │    │
│  │ 事件CRUD     │  │ 布局计算     │  │ 爬虫编排                │    │
│  └──────────────┘  └──────────────┘  └────────────────────────┘    │
└────────┬─────────────────────┬──────────────────────┬────────────────┘
         │                     │                      │
┌────────▼────────┐  ┌────────▼────────┐  ┌─────────▼────────────────┐
│   AI 分析层     │  │  数据持久层     │  │    爬虫引擎层             │
│  ┌────────────┐ │  │  ┌───────────┐ │  │  ┌──────────────────────┐ │
│  │ Classifier │ │  │  │PostgreSQL │ │  │  │ ArxivCrawler        │ │
│  │ Scorer     │ │  │  │ + pgvector│ │  │  │ HackerNewsCrawler   │ │
│  │ Correlator │ │  │  └───────────┘ │  │  │ RSSAggregator       │ │
│  │ Embedder   │ │  │  ┌───────────┐ │  │  │ GitHubCrawler       │ │
│  │ LayoutEng  │ │  │  │  Redis    │ │  │  │ ChineseMediaCrawler │ │
│  └────────────┘ │  │  │ (缓存)    │ │  │  │ PapersWithCode      │ │
└─────────────────┘  └───────────────┘  │  │ ...更多数据源         │ │
                                         │  └──────────────────────┘ │
                                         └───────────────────────────┘
                                                    │
                                          ┌─────────▼────────────────┐
                                          │    任务调度层              │
                                          │  ┌────────────────────┐  │
                                          │  │ Celery Beat        │  │
                                          │  │ 每周五 00:00 触发  │  │
                                          │  └────────────────────┘  │
                                          │  ┌────────────────────┐  │
                                          │  │ Celery Workers     │  │
                                          │  │ 分布式任务执行      │  │
                                          │  └────────────────────┘  │
                                          └──────────────────────────┘
```

### 1.2 核心设计原则

| 原则 | 实现方式 |
|------|---------|
| **异步优先** | FastAPI + httpx + asyncpg 全链路异步 |
| **关注点分离** | 爬虫/分析/存储 三层解耦 |
| **可恢复** | Celery 任务重试、幂等设计 |
| **可扩展** | 数据源插件化、分析管线可配置 |
| **可观测** | 结构化日志、爬虫日志表、性能指标 |

---

## 二、技术栈详细选型

### 2.1 核心技术栈

| 层级 | 技术 | 版本 | 选型理由 | 替代方案 |
|------|------|------|---------|----------|
| Web 框架 | **FastAPI** | 0.110+ | 异步高性能、自动 OpenAPI 文档、类型安全 | Starlette |
| 语言 | **Python** | 3.12+ | 生态丰富、AI 库多、爬虫友好 | — |
| 任务调度 | **Celery** + **Celery Beat** | 5.3+ | 分布式定时任务、成熟稳定 | APScheduler |
| 消息队列 | **Redis** | 7.x | Celery Broker + 缓存 + 速率限制 | RabbitMQ |
| 数据库 | **PostgreSQL** | 15+ | JSONB + 全文搜索 + pgvector | — |
| 向量扩展 | **pgvector** | 0.7+ | 向量存储 + 相似度搜索 | Pinecone |
| ORM | **SQLAlchemy** | 2.0+ | 异步支持、类型安全、迁移支持 | Tortoise |
| 数据库迁移 | **Alembic** | 1.13+ | SQLAlchemy 官方迁移工具 | — |
| HTTP 客户端 | **httpx** | 0.27+ | 异步、HTTP/2 支持 | aiohttp |
| RSS 解析 | **feedparser** | 6.x | 成熟稳定的 RSS/Atom 解析 | — |
| 无头浏览器 | **Playwright** | 1.42+ | 反爬降级、JS 渲染 | Selenium |
| AI 分析 | **OpenAI API** | 1.x | 分类/评分/关联发现 | 本地 LLM |
| 向量化 | **OpenAI Embeddings** | text-embedding-3-small | 文本向量化 | sentence-transformers |
| 数据校验 | **Pydantic** | 2.x | 类型安全、自动序列化 | — |
| 日志 | **structlog** | 24.x | 结构化 JSON 日志 | logging |
| 测试 | **pytest** + **pytest-asyncio** | 8.x | 异步测试支持 | unittest |
| 容器化 | **Docker** + **Docker Compose** | — | 一键部署 | K8s |
| 监控 | **Prometheus** + **Grafana** | — | 指标监控、告警 | — |

### 2.2 开发工具链

| 工具 | 用途 |
|------|------|
| **uv** | 包管理（比 pip 快 10-100x） |
| **ruff** | Linter + Formatter（替代 flake8 + black） |
| **mypy** | 静态类型检查 |
| **pre-commit** | Git 钩子自动化 |
| **pytest-cov** | 测试覆盖率 |

---

## 三、完整项目目录结构

```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py                         # FastAPI 入口、生命周期管理
│   ├── config.py                       # 配置管理（Pydantic Settings）
│   ├── database.py                     # 数据库连接池 + Session 管理
│   │
│   ├── models/                         # ═══ SQLAlchemy ORM 模型 ═══
│   │   ├── __init__.py                 # 导出所有模型
│   │   ├── base.py                     # 基础模型（id, timestamps）
│   │   ├── event.py                    # 事件模型
│   │   ├── connection.py               # 关联关系模型
│   │   ├── crawl_log.py                # 爬虫日志模型
│   │   └── tree_snapshot.py            # 树快照模型（历史版本）
│   │
│   ├── schemas/                        # ═══ Pydantic Schema ═══
│   │   ├── __init__.py
│   │   ├── event.py                    # 事件 Schema（请求/响应）
│   │   ├── tree.py                     # 树布局 Schema
│   │   ├── connection.py               # 关联关系 Schema
│   │   ├── crawl.py                    # 爬虫任务 Schema
│   │   ├── api.py                      # 统一 API 响应外壳
│   │   └── pagination.py              # 分页 Schema
│   │
│   ├── api/                            # ═══ API 路由层 ═══
│   │   ├── __init__.py
│   │   ├── deps.py                     # 依赖注入（Session, CurrentUser）
│   │   ├── router.py                   # 总路由注册
│   │   │
│   │   ├── v1/                         # API v1
│   │   │   ├── __init__.py
│   │   │   ├── events.py              # 事件 CRUD + 搜索
│   │   │   ├── tree.py                # 3D 树布局数据
│   │   │   ├── timeline.py            # 时间轴数据
│   │   │   ├── connections.py         # 关联关系查询
│   │   │   ├── admin.py               # 管理端点（触发爬虫/重算布局）
│   │   │   └── health.py             # 健康检查
│   │   │
│   │   └── websocket/
│   │       ├── __init__.py
│   │       ├── manager.py             # WebSocket 连接管理器
│   │       └── tree_ws.py             # 树数据实时推送
│   │
│   ├── services/                       # ═══ 业务逻辑层 ═══
│   │   ├── __init__.py
│   │   ├── event_service.py            # 事件服务（CRUD + 搜索 + 过滤）
│   │   ├── tree_service.py             # 树布局服务（计算 + 缓存 + 快照）
│   │   ├── timeline_service.py         # 时间轴服务（按月份聚合）
│   │   ├── connection_service.py       # 关联关系服务
│   │   ├── crawl_service.py            # 爬虫编排服务
│   │   └── notification_service.py     # WebSocket 通知服务
│   │
│   ├── crawlers/                       # ═══ 爬虫引擎层 ═══
│   │   ├── __init__.py
│   │   ├── base.py                     # 爬虫基类 + 抽象接口
│   │   ├── registry.py                 # 爬虫注册表（插件化）
│   │   ├── scheduler.py                # Celery Beat 调度配置
│   │   ├── pipeline.py                 # 数据处理管线（清洗/去重/标准化）
│   │   │
│   │   ├── sources/                    # ── 数据源实现 ──
│   │   │   ├── __init__.py
│   │   │   ├── arxiv_crawler.py        # ⭐ arXiv API（cs.AI/cs.LG/cs.CL/cs.RO）
│   │   │   ├── hackernews_crawler.py   # ⭐ Hacker News API（Firebase API）
│   │   │   ├── rss_aggregator.py       # ⭐ RSS 聚合（官方 Blogs）
│   │   │   ├── papers_with_code.py     # ⭐ Papers With Code API
│   │   │   ├── github_trending.py      # ⭐ GitHub Trending/Search API
│   │   │   ├── chinese_media.py        # 中文媒体（机器之心/36Kr/量子位）
│   │   │   ├── nvidia_crawler.py       # NVIDIA Blog
│   │   │   ├── huggingface_crawler.py  # Hugging Face Blog + Daily Papers
│   │   │   ├── tesla_crawler.py        # Tesla Newsroom
│   │   │   └── twitter_crawler.py      # Twitter/X（via Nitter/RSSHub）
│   │   │
│   │   ├── middleware/                 # ── 爬虫中间件 ──
│   │   │   ├── __init__.py
│   │   │   ├── rate_limiter.py         # 速率限制（per-domain）
│   │   │   ├── retry.py               # 重试策略（指数退避）
│   │   │   ├── proxy_rotator.py        # 代理轮换
│   │   │   ├── user_agent.py           # User-Agent 轮换
│   │   │   ├── cache.py               # 响应缓存（避免重复请求）
│   │   │   └── error_handler.py        # 错误捕获 + 降级
│   │   │
│   │   └── parsers/                    # ── 内容解析器 ──
│   │       ├── __init__.py
│   │       ├── html_parser.py          # HTML → 干净文本
│   │       ├── pdf_parser.py           # PDF 论文摘要提取
│   │       └── markdown_parser.py      # Markdown 解析
│   │
│   ├── analysis/                       # ═══ AI 分析层 ═══
│   │   ├── __init__.py
│   │   ├── pipeline.py                 # 分析管线（编排）
│   │   ├── classifier.py              # LLM 分类（主干/类别/子类别）
│   │   ├── scorer.py                  # LLM 评分（重要性/情感/里程碑）
│   │   ├── correlator.py              # 关联发现（向量相似度 + LLM）
│   │   ├── embedder.py                # 文本向量化（OpenAI Embeddings）
│   │   ├── deduplicator.py            # 智能去重（向量 + 标题相似度）
│   │   ├── layout_engine.py           # 3D 树形布局算法
│   │   ├── summarizer.py              # LLM 摘要生成
│   │   └── tag_generator.py           # 标签自动生成
│   │
│   ├── tasks/                          # ═══ Celery 任务 ═══
│   │   ├── __init__.py
│   │   ├── crawl_task.py              # 爬虫任务（周/日/手动）
│   │   ├── analysis_task.py           # AI 分析任务
│   │   ├── layout_task.py             # 布局重算任务
│   │   ├── maintenance_task.py        # 维护任务（清理/备份/优化）
│   │   └── notification_task.py       # 通知任务（WebSocket 推送）
│   │
│   ├── core/                           # ═══ 核心工具 ═══
│   │   ├── __init__.py
│   │   ├── security.py                 # 安全工具（API Key 验证）
│   │   ├── exceptions.py              # 自定义异常
│   │   ├── logging.py                 # 结构化日志配置
│   │   ├── cache.py                   # Redis 缓存封装
│   │   └── constants.py               # 全局常量
│   │
│   └── utils/                          # ═══ 工具函数 ═══
│       ├── __init__.py
│       ├── date_utils.py               # 日期处理
│       ├── text_utils.py               # 文本处理
│       ├── url_utils.py                # URL 标准化
│       └── hash_utils.py              # 哈希/指纹（去重用）
│
├── migrations/                         # ═══ Alembic 数据库迁移 ═══
│   ├── env.py
│   ├── script.py.mako
│   └── versions/
│       └── 001_initial_schema.py
│
├── tests/                              # ═══ 测试套件 ═══
│   ├── __init__.py
│   ├── conftest.py                     # 测试 fixture
│   ├── factories.py                    # 测试数据工厂
│   │
│   ├── unit/                           # 单元测试
│   │   ├── test_models/
│   │   ├── test_schemas/
│   │   ├── test_services/
│   │   ├── test_crawlers/
│   │   └── test_analysis/
│   │
│   ├── integration/                    # 集成测试
│   │   ├── test_api/
│   │   ├── test_database/
│   │   └── test_celery/
│   │
│   └── e2e/                            # 端到端测试
│       └── test_crawl_to_api.py
│
├── scripts/                            # ═══ 运维脚本 ═══
│   ├── seed_data.py                    # 种子数据（手动补充的历史里程碑）
│   ├── backup_db.py                    # 数据库备份
│   └── check_crawlers.py              # 爬虫健康检查
│
├── docker/                             # ═══ Docker 配置 ═══
│   ├── Dockerfile                      # 生产镜像
│   ├── Dockerfile.dev                  # 开发镜像
│   ├── docker-compose.yml              # 完整编排
│   ├── docker-compose.dev.yml          # 开发环境
│   └── nginx.conf                      # 反向代理配置
│
├── docs/                               # ═══ 文档 ═══
│   ├── api.md                          # API 文档
│   ├── crawlers.md                     # 爬虫配置说明
│   └── deployment.md                   # 部署指南
│
├── data/                               # ═══ 本地数据 ═══
│   ├── seed/                           # 种子数据 JSON
│   │   ├── milestones_2023.json
│   │   ├── milestones_2024.json
│   │   └── milestones_2025.json
│   └── exports/                        # 数据导出
│
├── pyproject.toml                      # 项目配置 (uv)
├── alembic.ini                         # Alembic 配置
├── .env.example                        # 环境变量模板
├── .python-version                     # Python 版本锁定
└── README.md
```

---

## 四、配置管理

### 4.1 环境变量配置

```python
# app/config.py
from pydantic_settings import BaseSettings
from pydantic import Field, field_validator
from typing import Optional
from enum import Enum

class Environment(str, Enum):
    DEVELOPMENT = "development"
    STAGING = "staging"
    PRODUCTION = "production"

class Settings(BaseSettings):
    """应用配置 — 所有敏感信息通过环境变量注入"""
    
    # ── 基础 ──
    app_name: str = "AI Evolution API"
    app_version: str = "1.0.0"
    environment: Environment = Environment.DEVELOPMENT
    debug: bool = False
    log_level: str = "INFO"
    secret_key: str  # 必须通过环境变量设置
    
    # ── 数据库 ──
    database_url: str  # postgresql+asyncpg://user:pass@host:5432/db
    database_pool_size: int = 20
    database_max_overflow: int = 10
    
    # ── Redis ──
    redis_url: str = "redis://localhost:6379/0"
    redis_cache_ttl: int = 300  # 5 分钟
    
    # ── Celery ──
    celery_broker_url: str = "redis://localhost:6379/1"
    celery_result_backend: str = "redis://localhost:6379/2"
    celery_worker_concurrency: int = 4
    
    # ── 爬虫配置 ──
    crawl_user_agents: list[str] = [
        "Mozilla/5.0 (compatible; AIEvolutionBot/1.0)",
    ]
    crawl_request_timeout: int = 30  # 秒
    crawl_max_retries: int = 3
    crawl_retry_delay: int = 60  # 秒
    crawl_concurrent_limit: int = 10  # 并发请求上限
    
    # ── 代理配置（可选）──
    proxy_enabled: bool = False
    proxy_list: list[str] = []
    
    # ── AI 分析配置 ──
    openai_api_key: Optional[str] = None
    openai_model: str = "gpt-4o-mini"
    openai_embedding_model: str = "text-embedding-3-small"
    openai_max_tokens: int = 4096
    openai_temperature: float = 0.1
    analysis_batch_size: int = 20  # 每批分析数量
    
    # ── 3D 布局配置 ──
    tree_x_range: tuple[float, float] = (0.0, 100.0)
    tree_y_range: tuple[float, float] = (-20.0, 20.0)
    tree_z_range: tuple[float, float] = (0.0, 50.0)
    tree_force_iterations: int = 50
    tree_min_node_distance: float = 2.0
    
    # ── API 配置 ──
    api_prefix: str = "/api/v1"
    api_rate_limit: int = 100  # 每分钟
    api_cors_origins: list[str] = ["http://localhost:3000"]
    
    # ── WebSocket 配置 ──
    ws_heartbeat_interval: int = 30  # 秒
    
    # ── 数据源配置 ──
    arxiv_categories: list[str] = ["cs.AI", "cs.LG", "cs.CL", "cs.RO", "cs.CV"]
    arxiv_max_results: int = 200
    
    rss_feeds: dict[str, list[str]] = {
        "official_blogs": [
            "https://openai.com/blog/rss.xml",
            "https://deepmind.google/blog/rss.xml",
            "https://www.anthropic.com/rss.xml",
            "https://ai.meta.com/blog/rss/",
            "https://www.microsoft.com/en-us/research/blog/feed/",
            "https://blogs.nvidia.com/feed/",
            "https://huggingface.co/blog/feed.xml",
        ],
        "chinese_media": [
            "https://www.jiqizhixin.com/rss",
            "https://36kr.com/feed",
        ],
        "tech_media": [
            "https://venturebeat.com/category/ai/feed/",
            "https://thegradient.pub/rss/",
        ],
    }
    
    github_trending_languages: list[str] = ["python", "typescript", "rust"]
    github_search_topics: list[str] = ["artificial-intelligence", "large-language-models", "machine-learning"]
    
    @field_validator("secret_key")
    @classmethod
    def validate_secret_key(cls, v: str, info) -> str:
        env = info.data.get("environment", Environment.DEVELOPMENT)
        if env == Environment.PRODUCTION and v == "changeme":
            raise ValueError("secret_key must be changed in production")
        return v
    
    model_config = {
        "env_file": ".env",
        "env_file_encoding": "utf-8",
        "case_sensitive": False,
    }

settings = Settings()
```

### 4.2 环境变量模板

```bash
# .env.example

# ── 基础 ──
APP_NAME=AI Evolution API
ENVIRONMENT=development
DEBUG=true
LOG_LEVEL=INFO
SECRET_KEY=your-secret-key-here-change-in-production

# ── 数据库 ──
DATABASE_URL=postgresql+asyncpg://ai_user:ai_pass@localhost:5432/ai_evolution
DATABASE_POOL_SIZE=20

# ── Redis ──
REDIS_URL=redis://localhost:6379/0

# ── Celery ──
CELERY_BROKER_URL=redis://localhost:6379/1
CELERY_RESULT_BACKEND=redis://localhost:6379/2

# ── AI 分析 ──
OPENAI_API_KEY=sk-xxxxx
OPENAI_MODEL=gpt-4o-mini
OPENAI_EMBEDDING_MODEL=text-embedding-3-small

# ── 爬虫（可选代理）──
PROXY_ENABLED=false
PROXY_LIST=[]

# ── CORS ──
API_CORS_ORIGINS=["http://localhost:3000", "https://ai-evolution.vercel.app"]
```

---

## 五、数据库设计（详细）

### 5.1 ER 图

```
┌──────────────────┐       ┌──────────────────────┐       ┌──────────────────┐
│     events       │       │    connections        │       │   crawl_logs     │
├──────────────────┤       ├──────────────────────┤       ├──────────────────┤
│ id (UUID, PK)    │◄──┐   │ id (UUID, PK)        │   ┌──▶│ id (UUID, PK)    │
│ title (TEXT)     │   │   │ source_event_id (FK) │───┘   │ crawl_type       │
│ summary (TEXT)   │   └───│ target_event_id (FK) │       │ started_at       │
│ date (DATE)      │       │ relation_type        │       │ finished_at      │
│ source           │       │ strength             │       │ status           │
│ url (TEXT)       │       │ metadata (JSONB)     │       │ total_crawled    │
│ trunk            │       │ created_at           │       │ after_dedup      │
│ category         │       └──────────────────────┘       │ saved_count      │
│ subcategory      │                                      │ error_log (JSONB)│
│ importance       │       ┌──────────────────────┐       └──────────────────┘
│ sentiment        │       │   tree_snapshots     │
│ milestone_level  │       ├──────────────────────┤
│ embedding (vec)  │       │ id (UUID, PK)        │
│ tags (TEXT[])    │       │ snapshot_date        │
│ metadata (JSONB) │       │ nodes_data (JSONB)   │
│ position_x/y/z   │       │ connections_data     │
│ node_size        │       │ stats (JSONB)        │
│ crawl_id (FK)    │──────▶│ created_at           │
│ created_at       │       └──────────────────────┘
│ updated_at       │
└──────────────────┘
```

### 5.2 完整 DDL

```sql
-- ═══════════════════════════════════════════
-- 启用扩展
-- ═══════════════════════════════════════════
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "vector";       -- pgvector
CREATE EXTENSION IF NOT EXISTS "pg_trgm";      -- 模糊搜索

-- ═══════════════════════════════════════════
-- 事件表
-- ═══════════════════════════════════════════
CREATE TABLE events (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- 基本信息
    title           TEXT NOT NULL,
    summary         TEXT,
    full_content    TEXT,                        -- 完整内容（可选）
    date            DATE NOT NULL,
    source          VARCHAR(100) NOT NULL,       -- arxiv, hackernews, openai_blog...
    source_id       VARCHAR(500),                -- 数据源中的原始 ID
    url             TEXT,
    image_url       TEXT,
    
    -- 主干维度
    trunk           VARCHAR(20) NOT NULL 
                    CHECK (trunk IN ('llm', 'hardware', 'product')),
    category        VARCHAR(50),                 -- Transformer, 芯片, 聊天助手...
    subcategory     VARCHAR(50),                 -- GPT系列, NVIDIA, Cursor...
    
    -- 评分
    importance      NUMERIC(3,2) CHECK (importance BETWEEN 1 AND 10),
    sentiment       NUMERIC(3,2) CHECK (sentiment BETWEEN -1 AND 1),
    milestone_level CHAR(1) CHECK (milestone_level IN ('S', 'A', 'B', 'C', 'D')),
    
    -- 向量 & 标签
    embedding       vector(1536),                -- OpenAI text-embedding-3-small
    tags            TEXT[] DEFAULT '{}',
    
    -- 灵活元数据
    metadata        JSONB DEFAULT '{}',
    -- 示例: {"authors": ["..."], "paper_id": "...", "upvotes": 42}
    
    -- 3D 布局坐标（由 layout_engine 计算）
    position_x      NUMERIC(8,4),
    position_y      NUMERIC(8,4),
    position_z      NUMERIC(8,4),
    node_size       NUMERIC(4,2),
    node_shape      VARCHAR(20) DEFAULT 'sphere',  -- sphere/cube/octahedron/diamond
    
    -- 去重指纹
    content_hash    VARCHAR(64),                 -- SHA-256 内容指纹
    
    -- 关联爬虫批次
    crawl_id        UUID,
    
    -- 时间戳
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW(),
    
    -- 约束
    CONSTRAINT unique_source_id UNIQUE (source, source_id),
    CONSTRAINT unique_content_hash UNIQUE (content_hash)
);

-- ═══════════════════════════════════════════
-- 关联关系表
-- ═══════════════════════════════════════════
CREATE TABLE connections (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    source_event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    target_event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    
    relation_type   VARCHAR(30) NOT NULL CHECK (
        relation_type IN (
            'tech_support',     -- 技术支撑
            'demand_driven',    -- 需求驱动
            'co_evolution',     -- 协同进化
            'competition',      -- 竞争关系
            'derivation'        -- 衍生关系
        )
    ),
    
    strength        NUMERIC(3,2) CHECK (strength BETWEEN 0 AND 1),
    description     TEXT,                        -- 关联描述
    metadata        JSONB DEFAULT '{}',
    
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT unique_connection UNIQUE (source_event_id, target_event_id),
    CONSTRAINT no_self_connection CHECK (source_event_id != target_event_id)
);

-- ═══════════════════════════════════════════
-- 爬虫日志表
-- ═══════════════════════════════════════════
CREATE TABLE crawl_logs (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    crawl_type      VARCHAR(20) NOT NULL CHECK (
        crawl_type IN ('weekly', 'daily', 'manual')
    ),
    
    started_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    finished_at     TIMESTAMPTZ,
    
    status          VARCHAR(20) DEFAULT 'running' CHECK (
        status IN ('running', 'success', 'failed', 'partial')
    ),
    
    -- 统计
    total_crawled   INT DEFAULT 0,              -- 总抓取数
    after_dedup     INT DEFAULT 0,              -- 去重后
    analyzed_count  INT DEFAULT 0,              -- AI 分析完成
    saved_count     INT DEFAULT 0,              -- 成功入库
    error_count     INT DEFAULT 0,              -- 错误数
    
    -- 按数据源统计
    source_stats    JSONB DEFAULT '{}',
    -- 示例: {"arxiv": {"crawled": 50, "saved": 30}, "hackernews": {...}}
    
    -- 错误详情
    error_log       JSONB DEFAULT '[]',
    -- 示例: [{"source": "arxiv", "error": "timeout", "count": 3}]
    
    -- 执行信息
    worker_id       VARCHAR(100),               -- 执行任务的 worker
    duration_seconds NUMERIC(8,2)
);

-- ═══════════════════════════════════════════
-- 树快照表（历史记录）
-- ═══════════════════════════════════════════
CREATE TABLE tree_snapshots (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    snapshot_date   DATE NOT NULL UNIQUE,
    
    -- 完整布局数据（JSONB）
    nodes_data      JSONB NOT NULL,             -- 所有节点坐标+属性
    connections_data JSONB NOT NULL,            -- 所有连线
    
    -- 统计信息
    stats           JSONB DEFAULT '{}',
    -- {"total_nodes": 500, "total_connections": 200, "by_trunk": {...}}
    
    crawl_log_id    UUID REFERENCES crawl_logs(id),
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ═══════════════════════════════════════════
-- 索引
-- ═══════════════════════════════════════════

-- 事件表索引
CREATE INDEX idx_events_trunk ON events(trunk);
CREATE INDEX idx_events_date ON events(date DESC);
CREATE INDEX idx_events_importance ON events(importance DESC);
CREATE INDEX idx_events_category ON events(category);
CREATE INDEX idx_events_source ON events(source);
CREATE INDEX idx_events_tags ON events USING GIN(tags);
CREATE INDEX idx_events_metadata ON events USING GIN(metadata);
CREATE INDEX idx_events_content_hash ON events(content_hash);
CREATE INDEX idx_events_trunk_date ON events(trunk, date DESC);
CREATE INDEX idx_events_date_trunk ON events(date DESC, trunk);

-- 全文搜索索引
CREATE INDEX idx_events_title_search ON events USING GIN(to_tsvector('english', title));
CREATE INDEX idx_events_title_trgm ON events USING GIN(title gin_trgm_ops);

-- 向量索引（余弦相似度）
CREATE INDEX idx_events_embedding ON events 
    USING ivfflat (embedding vector_cosine_ops)
    WITH (lists = 100);

-- 关联表索引
CREATE INDEX idx_connections_source ON connections(source_event_id);
CREATE INDEX idx_connections_target ON connections(target_event_id);
CREATE INDEX idx_connections_type ON connections(relation_type);

-- 爬虫日志索引
CREATE INDEX idx_crawl_logs_date ON crawl_logs(started_at DESC);
CREATE INDEX idx_crawl_logs_status ON crawl_logs(status);

-- 快照索引
CREATE INDEX idx_snapshots_date ON tree_snapshots(snapshot_date DESC);

-- ═══════════════════════════════════════════
-- 触发器 — 自动更新 updated_at
-- ═══════════════════════════════════════════
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_events_updated_at
    BEFORE UPDATE ON events
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at();
```

---

## 六、爬虫系统详细设计

### 6.1 爬虫调度策略

| 调度类型 | 触发时间 | 数据源范围 | 说明 |
|----------|---------|-----------|------|
| **周全量爬取** | 每周五 00:00 | 所有 20 个数据源 | 完整抓取、全面分析 |
| **日增量爬取** | 每天 06:30 | 仅第一梯队 7 个源 | 快速补充、保持时效 |
| **手动触发** | 管理员请求 | 可指定数据源 | 调试/补充数据 |
| **紧急爬取** | 检测到重大事件 | 相关源深度爬取 | 里程碑事件快速响应 |

### 6.2 爬虫基类与注册表

```python
# app/crawlers/base.py
from abc import ABC, abstractmethod
from enum import Enum
from datetime import datetime
from dataclasses import dataclass, field
from typing import Optional, Any
from uuid import UUID
import structlog

logger = structlog.get_logger()


class CrawlStrategy(Enum):
    """抓取策略枚举"""
    API = "api"           # 官方 API — 最可靠、无反爬
    RSS = "rss"           # RSS 订阅 — 稳定、标准化
    WEB_SCRAPE = "web"    # 网页抓取 — 需要处理反爬
    SEARCH_API = "search" # 搜索 API（GitHub Search）


class CrawlPriority(Enum):
    """爬虫优先级"""
    TIER_1 = 1   # 必须抓取（arXiv, HN, 官方博客）
    TIER_2 = 2   # 重要（中文媒体, GitHub, NVIDIA）
    TIER_3 = 3   # 补充（Twitter, Substack）


@dataclass
class RawItem:
    """爬虫原始数据项"""
    source: str
    source_id: str
    title: str
    url: str
    date: datetime
    content: str
    raw_data: dict[str, Any] = field(default_factory=dict)


@dataclass
class ParsedItem:
    """解析后的标准化数据项"""
    source: str
    source_id: str
    title: str
    summary: str
    url: str
    date: datetime
    authors: list[str] = field(default_factory=list)
    tags: list[str] = field(default_factory=list)
    content_type: str = "article"  # paper/product/hardware/news/blog
    image_url: Optional[str] = None
    metadata: dict[str, Any] = field(default_factory=dict)
    content_hash: Optional[str] = None


class BaseCrawler(ABC):
    """
    爬虫基类 — 所有数据源必须继承此类
    
    生命周期:
    1. fetch()   — 从数据源获取原始数据
    2. parse()   — 解析为统一的 ParsedItem 格式
    3. crawl()   — 编排完整的爬取流程
    """
    
    # ── 子类必须定义 ──
    name: str
    strategy: CrawlStrategy
    priority: CrawlPriority = CrawlPriority.TIER_1
    
    # ── 子类可选覆盖 ──
    rate_limit: int = 60           # 每分钟最大请求数
    request_timeout: int = 30      # 请求超时（秒）
    max_results: int = 200         # 单次最大返回数
    
    def __init__(self):
        self._client: Optional[httpx.AsyncClient] = None
        self.stats = {"crawled": 0, "parsed": 0, "errors": 0}
    
    async def _get_client(self) -> httpx.AsyncClient:
        if self._client is None or self._client.is_closed:
            self._client = httpx.AsyncClient(
                timeout=httpx.Timeout(self.request_timeout),
                follow_redirects=True,
                headers={
                    "User-Agent": settings.crawl_user_agents[0],
                    "Accept": "application/json, application/xml, text/html",
                },
            )
        return self._client
    
    @abstractmethod
    async def fetch(self, since: datetime) -> list[RawItem]:
        """
        从数据源获取原始数据
        
        Args:
            since: 只抓取此时间之后的数据（增量爬取）
        
        Returns:
            原始数据项列表
        """
        ...
    
    @abstractmethod
    def parse(self, raw: RawItem) -> Optional[ParsedItem]:
        """
        将原始数据解析为标准化格式
        
        Args:
            raw: 原始数据项
        
        Returns:
            解析后的数据项，如果无法解析则返回 None
        """
        ...
    
    async def crawl(self, since: datetime) -> list[ParsedItem]:
        """
        执行完整爬取流程
        
        1. fetch() 获取原始数据
        2. parse() 解析每条数据
        3. 过滤无效数据
        4. 记录统计信息
        """
        logger.info(f"Starting crawl: {self.name}", since=since.isoformat())
        
        try:
            # Step 1: 获取原始数据
            raw_items = await self.fetch(since)
            self.stats["crawled"] = len(raw_items)
            logger.info(f"Fetched {len(raw_items)} items from {self.name}")
            
            # Step 2: 解析每条数据
            parsed_items = []
            for raw in raw_items:
                try:
                    parsed = self.parse(raw)
                    if parsed is not None:
                        # 计算内容指纹（去重用）
                        parsed.content_hash = self._compute_hash(parsed)
                        parsed_items.append(parsed)
                        self.stats["parsed"] += 1
                except Exception as e:
                    self.stats["errors"] += 1
                    logger.warning(
                        f"Failed to parse item from {self.name}",
                        error=str(e),
                        raw_title=raw.title[:100],
                    )
            
            logger.info(
                f"Crawl completed: {self.name}",
                crawled=self.stats["crawled"],
                parsed=self.stats["parsed"],
                errors=self.stats["errors"],
            )
            
            return parsed_items
            
        except Exception as e:
            logger.error(f"Crawl failed: {self.name}", error=str(e))
            raise
        finally:
            if self._client:
                await self._client.aclose()
    
    def _compute_hash(self, item: ParsedItem) -> str:
        """计算内容指纹（用于去重）"""
        import hashlib
        content = f"{item.title}|{item.url}|{item.date.isoformat()}"
        return hashlib.sha256(content.encode()).hexdigest()


# app/crawlers/registry.py
class CrawlerRegistry:
    """
    爬虫注册表 — 管理所有数据源爬虫
    
    支持:
    - 按优先级获取爬虫列表
    - 按策略过滤
    - 动态启用/禁用
    """
    
    _crawlers: dict[str, BaseCrawler] = {}
    
    @classmethod
    def register(cls, crawler_class: type[BaseCrawler]) -> type[BaseCrawler]:
        """注册爬虫（装饰器模式）"""
        instance = crawler_class()
        cls._crawlers[instance.name] = instance
        return crawler_class
    
    @classmethod
    def get(cls, name: str) -> Optional[BaseCrawler]:
        return cls._crawlers.get(name)
    
    @classmethod
    def get_by_priority(cls, priority: CrawlPriority) -> list[BaseCrawler]:
        return [
            c for c in cls._crawlers.values()
            if c.priority == priority
        ]
    
    @classmethod
    def get_tier_1(cls) -> list[BaseCrawler]:
        return cls.get_by_priority(CrawlPriority.TIER_1)
    
    @classmethod
    def get_all(cls) -> list[BaseCrawler]:
        return list(cls._crawlers.values())
```

### 6.3 各数据源爬虫实现

#### 6.3.1 arXiv 爬虫

```python
# app/crawlers/sources/arxiv_crawler.py
import httpx
import xml.etree.ElementTree as ET
from datetime import datetime
from app.crawlers.base import BaseCrawler, RawItem, ParsedItem, CrawlStrategy, CrawlPriority
from app.crawlers.registry import CrawlerRegistry
from app.config import settings


@CrawlerRegistry.register
class ArxivCrawler(BaseCrawler):
    """
    arXiv 论文爬虫
    
    数据源: http://export.arxiv.org/api/query
    策略: 官方 API（无反爬）
    覆盖: cs.AI, cs.LG, cs.CL, cs.RO, cs.CV
    
    返回字段:
    - title, summary, authors, categories
    - published date, arxiv ID, PDF URL
    """
    
    name = "arxiv"
    strategy = CrawlStrategy.API
    priority = CrawlPriority.TIER_1
    rate_limit = 30  # arXiv 建议 3s 间隔
    max_results = settings.arxiv_max_results
    
    ATOM_NS = "{http://www.w3.org/2005/Atom}"
    ARXIV_NS = "{http://arxiv.org/schemas/atom}"
    
    API_URL = "http://export.arxiv.org/api/query"
    
    async def fetch(self, since: datetime) -> list[RawItem]:
        client = await self._get_client()
        
        # 构建查询
        categories = " OR ".join(f"cat:{cat}" for cat in settings.arxiv_categories)
        
        params = {
            "search_query": categories,
            "start": 0,
            "max_results": self.max_results,
            "sortBy": "submittedDate",
            "sortOrder": "descending",
        }
        
        response = await client.get(self.API_URL, params=params)
        response.raise_for_status()
        
        # 解析 Atom XML
        return self._parse_atom_xml(response.text, since)
    
    def _parse_atom_xml(self, xml_text: str, since: datetime) -> list[RawItem]:
        root = ET.fromstring(xml_text)
        items = []
        
        for entry in root.findall(f"{self.ATOM_NS}entry"):
            published = datetime.fromisoformat(
                entry.find(f"{self.ATOM_NS}published").text.replace("Z", "+00:00")
            )
            
            if published < since:
                continue
            
            # 提取 arXiv ID
            id_url = entry.find(f"{self.ATOM_NS}id").text
            arxiv_id = id_url.split("/abs/")[-1]
            
            items.append(RawItem(
                source="arxiv",
                source_id=arxiv_id,
                title=entry.find(f"{self.ATOM_NS}title").text.strip().replace("\n", " "),
                url=id_url,
                date=published,
                content=entry.find(f"{self.ATOM_NS}summary").text.strip(),
                raw_data={
                    "authors": [
                        author.find(f"{self.ATOM_NS}name").text
                        for author in entry.findall(f"{self.ATOM_NS}author")
                    ],
                    "categories": [
                        cat.get("term")
                        for cat in entry.findall(f"{self.ATOM_NS}category")
                    ],
                    "pdf_url": next(
                        (link.get("href") for link in entry.findall(f"{self.ATOM_NS}link")
                         if link.get("title") == "pdf"),
                        None
                    ),
                },
            ))
        
        return items
    
    def parse(self, raw: RawItem) -> ParsedItem:
        return ParsedItem(
            source=raw.source,
            source_id=raw.source_id,
            title=raw.title,
            summary=raw.content,
            url=raw.url,
            date=raw.date,
            authors=raw.raw_data.get("authors", []),
            tags=raw.raw_data.get("categories", []),
            content_type="paper",
            metadata={
                "pdf_url": raw.raw_data.get("pdf_url"),
                "arxiv_id": raw.source_id,
            },
        )
```

#### 6.3.2 Hacker News 爬虫

```python
# app/crawlers/sources/hackernews_crawler.py
import httpx
from datetime import datetime, timezone
from app.crawlers.base import BaseCrawler, RawItem, ParsedItem, CrawlStrategy, CrawlPriority
from app.crawlers.registry import CrawlerRegistry


@CrawlerRegistry.register
class HackerNewsCrawler(BaseCrawler):
    """
    Hacker News 爬虫
    
    数据源: https://hacker-news.firebaseio.com/v0/
    策略: 官方 Firebase API（无反爬）
    
    抓取逻辑:
    1. 获取 top/new stories IDs
    2. 过滤 AI 相关（关键词匹配）
    3. 获取完整 story 详情
    """
    
    name = "hackernews"
    strategy = CrawlStrategy.API
    priority = CrawlPriority.TIER_1
    rate_limit = 120  # Firebase 限速较宽松
    
    API_URL = "https://hacker-news.firebaseio.com/v0"
    
    # AI 相关关键词过滤
    AI_KEYWORDS = {
        "ai", "artificial intelligence", "llm", "gpt", "claude", "gemini",
        "machine learning", "deep learning", "neural network", "transformer",
        "openai", "anthropic", "deepmind", "meta ai", "chatgpt", "copilot",
        "diffusion", "stable diffusion", "midjourney", "sora", "robot",
        "autonomous", "agent", "rag", "fine-tuning", "rlhf", "multimodal",
        "embedding", "vector database", "nvidia", "hugging face", "ollama",
        "cursor", "devin", "language model", "foundation model",
    }
    
    async def fetch(self, since: datetime) -> list[RawItem]:
        client = await self._get_client()
        
        # 获取最新 stories
        resp = await client.get(f"{self.API_URL}/newstories.json")
        resp.raise_for_status()
        story_ids = resp.json()[:200]  # 取最新 200 个
        
        items = []
        for story_id in story_ids:
            try:
                story_resp = await client.get(f"{self.API_URL}/item/{story_id}.json")
                if story_resp.status_code != 200:
                    continue
                
                story = story_resp.json()
                if not story or story.get("type") != "story":
                    continue
                
                # 检查时间
                post_time = datetime.fromtimestamp(story["time"], tz=timezone.utc)
                if post_time < since:
                    continue
                
                # AI 相关过滤
                title_lower = story.get("title", "").lower()
                if not any(kw in title_lower for kw in self.AI_KEYWORDS):
                    continue
                
                items.append(RawItem(
                    source="hackernews",
                    source_id=str(story_id),
                    title=story.get("title", ""),
                    url=story.get("url", f"https://news.ycombinator.com/item?id={story_id}"),
                    date=post_time,
                    content=story.get("text", ""),
                    raw_data={
                        "score": story.get("score", 0),
                        "descendants": story.get("descendants", 0),  # 评论数
                        "by": story.get("by", ""),
                        "hn_url": f"https://news.ycombinator.com/item?id={story_id}",
                    },
                ))
            except Exception:
                continue
        
        return items
    
    def parse(self, raw: RawItem) -> ParsedItem:
        return ParsedItem(
            source=raw.source,
            source_id=raw.source_id,
            title=raw.title,
            summary=raw.content or raw.title,
            url=raw.url,
            date=raw.date,
            tags=["hackernews"],
            content_type="news",
            metadata={
                "score": raw.raw_data.get("score", 0),
                "comments": raw.raw_data.get("descendants", 0),
                "author": raw.raw_data.get("by", ""),
                "hn_url": raw.raw_data.get("hn_url"),
            },
        )
```

#### 6.3.3 RSS 聚合爬虫（官方博客）

```python
# app/crawlers/sources/rss_aggregator.py
import feedparser
import httpx
from datetime import datetime
from dateutil import parser as dateutil_parser
from app.crawlers.base import BaseCrawler, RawItem, ParsedItem, CrawlStrategy, CrawlPriority
from app.crawlers.registry import CrawlerRegistry
from app.config import settings


@CrawlerRegistry.register
class RSSAggregatorCrawler(BaseCrawler):
    """
    RSS 聚合爬虫 — 统一处理所有 RSS 数据源
    
    覆盖:
    - OpenAI Blog, DeepMind Blog, Anthropic Blog
    - Meta AI Blog, Microsoft Research, NVIDIA Blog
    - Hugging Face Blog
    - VentureBeat AI, The Gradient
    - 机器之心, 36Kr
    """
    
    name = "rss_aggregator"
    strategy = CrawlStrategy.RSS
    priority = CrawlPriority.TIER_1
    
    async def fetch(self, since: datetime) -> list[RawItem]:
        items = []
        
        # 遍历所有 RSS 源
        for group, feeds in settings.rss_feeds.items():
            for feed_url in feeds:
                try:
                    feed_items = await self._fetch_single_feed(feed_url, since, group)
                    items.extend(feed_items)
                except Exception as e:
                    self.stats["errors"] += 1
                    continue
        
        return items
    
    async def _fetch_single_feed(
        self, feed_url: str, since: datetime, group: str
    ) -> list[RawItem]:
        client = await self._get_client()
        
        response = await client.get(feed_url)
        response.raise_for_status()
        
        feed = feedparser.parse(response.text)
        source_name = self._extract_source_name(feed_url)
        
        items = []
        for entry in feed.entries:
            # 解析发布时间
            pub_date = self._parse_date(entry)
            if pub_date and pub_date < since:
                continue
            
            # 提取内容
            content = ""
            if hasattr(entry, "summary"):
                content = entry.summary
            elif hasattr(entry, "content") and entry.content:
                content = entry.content[0].get("value", "")
            
            items.append(RawItem(
                source=source_name,
                source_id=entry.get("id", entry.get("link", "")),
                title=entry.get("title", ""),
                url=entry.get("link", ""),
                date=pub_date or datetime.now(),
                content=content,
                raw_data={
                    "feed_group": group,
                    "feed_url": feed_url,
                    "authors": [a.get("name", "") for a in entry.get("authors", [])],
                    "tags": [t.get("term", "") for t in entry.get("tags", [])],
                },
            ))
        
        return items
    
    def _parse_date(self, entry) -> datetime | None:
        for field in ["published", "updated", "created"]:
            if hasattr(entry, field):
                try:
                    return dateutil_parser.parse(getattr(entry, field))
                except (ValueError, TypeError):
                    continue
        return None
    
    def _extract_source_name(self, feed_url: str) -> str:
        """从 URL 提取数据源名称"""
        domain_map = {
            "openai.com": "openai_blog",
            "deepmind.google": "deepmind_blog",
            "anthropic.com": "anthropic_blog",
            "ai.meta.com": "meta_ai_blog",
            "microsoft.com": "ms_research",
            "nvidia.com": "nvidia_blog",
            "huggingface.co": "huggingface_blog",
            "venturebeat.com": "venturebeat",
            "thegradient.pub": "the_gradient",
            "jiqizhixin.com": "jiqizhixin",
            "36kr.com": "36kr",
        }
        for domain, name in domain_map.items():
            if domain in feed_url:
                return name
        return "rss_unknown"
    
    def parse(self, raw: RawItem) -> ParsedItem:
        return ParsedItem(
            source=raw.source,
            source_id=raw.source_id,
            title=raw.title,
            summary=raw.content[:500] if raw.content else raw.title,
            url=raw.url,
            date=raw.date,
            authors=raw.raw_data.get("authors", []),
            tags=raw.raw_data.get("tags", []),
            content_type="blog",
            metadata={
                "feed_group": raw.raw_data.get("feed_group"),
            },
        )
```

#### 6.3.4 GitHub Trending 爬虫

```python
# app/crawlers/sources/github_trending.py
import httpx
from datetime import datetime, timezone, timedelta
from app.crawlers.base import BaseCrawler, RawItem, ParsedItem, CrawlStrategy, CrawlPriority
from app.crawlers.registry import CrawlerRegistry
from app.config import settings


@CrawlerRegistry.register
class GitHubTrendingCrawler(BaseCrawler):
    """
    GitHub AI 项目爬虫
    
    数据源: GitHub Search API + Trending
    策略: Search API（需要 token 提高限额）
    
    抓取:
    - AI/ML 相关的新兴仓库
    - 按 star 增长排序
    - 按语言过滤
    """
    
    name = "github_trending"
    strategy = CrawlStrategy.SEARCH_API
    priority = CrawlPriority.TIER_2
    
    SEARCH_URL = "https://api.github.com/search/repositories"
    
    async def fetch(self, since: datetime) -> list[RawItem]:
        client = await self._get_client()
        
        items = []
        
        for topic in settings.github_search_topics:
            try:
                params = {
                    "q": f"topic:{topic} created:>{since.strftime('%Y-%m-%d')}",
                    "sort": "stars",
                    "order": "desc",
                    "per_page": 30,
                }
                
                response = await client.get(self.SEARCH_URL, params=params)
                if response.status_code == 403:
                    # Rate limited
                    break
                
                response.raise_for_status()
                data = response.json()
                
                for repo in data.get("items", []):
                    items.append(RawItem(
                        source="github",
                        source_id=repo["full_name"],
                        title=repo["full_name"],
                        url=repo["html_url"],
                        date=datetime.fromisoformat(repo["created_at"].replace("Z", "+00:00")),
                        content=repo.get("description", ""),
                        raw_data={
                            "stars": repo["stargazers_count"],
                            "forks": repo["forks_count"],
                            "language": repo.get("language"),
                            "topics": repo.get("topics", []),
                            "owner": repo["owner"]["login"],
                            "readme_url": f"https://api.github.com/repos/{repo['full_name']}/readme",
                        },
                    ))
            except Exception:
                continue
        
        return items
    
    def parse(self, raw: RawItem) -> ParsedItem:
        return ParsedItem(
            source=raw.source,
            source_id=raw.source_id,
            title=raw.title,
            summary=raw.content or raw.title,
            url=raw.url,
            date=raw.date,
            tags=raw.raw_data.get("topics", []),
            content_type="product",
            metadata={
                "stars": raw.raw_data.get("stars", 0),
                "forks": raw.raw_data.get("forks", 0),
                "language": raw.raw_data.get("language"),
                "github_type": "repository",
            },
        )
```

### 6.4 数据处理管线

```python
# app/crawlers/pipeline.py
import structlog
from dataclasses import dataclass
from datetime import datetime
from typing import Optional
from app.crawlers.base import ParsedItem
from app.crawlers.registry import CrawlerRegistry, BaseCrawler

logger = structlog.get_logger()


@dataclass
class CrawlResult:
    """单次爬取的结果"""
    crawl_id: str
    source_stats: dict[str, dict[str, int]]
    all_items: list[ParsedItem]
    deduped_items: list[ParsedItem]
    new_items: list[ParsedItem]
    errors: list[dict]


class CrawlPipeline:
    """
    爬虫数据管线 — 编排完整的爬取→清洗→去重→入库流程
    
    流程:
    1. 并行执行所有爬虫
    2. 汇总结果
    3. 数据清洗（标准化、过滤无效）
    4. 智能去重（内容指纹 + 向量相似度）
    5. 数据库比对（过滤已存在的）
    6. 返回新数据
    """
    
    def __init__(self, db_session):
        self.db = db_session
    
    async def run(
        self,
        crawlers: list[BaseCrawler],
        since: datetime,
    ) -> CrawlResult:
        """执行完整管线"""
        import uuid
        crawl_id = str(uuid.uuid4())
        
        logger.info("Starting crawl pipeline", crawl_id=crawl_id, crawler_count=len(crawlers))
        
        # Phase 1: 并行爬取
        all_items = await self._parallel_crawl(crawlers, since)
        
        # Phase 2: 数据清洗
        cleaned = self._clean_data(all_items)
        
        # Phase 3: 去重
        deduped = self._deduplicate(cleaned)
        
        # Phase 4: 数据库比对
        new_items = await self._filter_existing(deduped)
        
        logger.info(
            "Crawl pipeline completed",
            crawl_id=crawl_id,
            total=len(all_items),
            cleaned=len(cleaned),
            deduped=len(deduped),
            new=len(new_items),
        )
        
        return CrawlResult(
            crawl_id=crawl_id,
            source_stats={c.name: c.stats for c in crawlers},
            all_items=all_items,
            deduped_items=deduped,
            new_items=new_items,
            errors=[],
        )
    
    async def _parallel_crawl(
        self,
        crawlers: list[BaseCrawler],
        since: datetime,
    ) -> list[ParsedItem]:
        """并行执行所有爬虫"""
        import asyncio
        
        tasks = [crawler.crawl(since) for crawler in crawlers]
        results = await asyncio.gather(*tasks, return_exceptions=True)
        
        all_items = []
        for result in results:
            if isinstance(result, Exception):
                logger.error("Crawler failed", error=str(result))
            elif isinstance(result, list):
                all_items.extend(result)
        
        return all_items
    
    def _clean_data(self, items: list[ParsedItem]) -> list[ParsedItem]:
        """数据清洗"""
        cleaned = []
        
        for item in items:
            # 过滤无效数据
            if not item.title or len(item.title.strip()) < 5:
                continue
            if not item.url:
                continue
            if item.date.year < 2023:
                continue
            
            # 标准化
            item.title = item.title.strip()
            item.summary = (item.summary or "").strip()[:2000]
            
            cleaned.append(item)
        
        return cleaned
    
    def _deduplicate(self, items: list[ParsedItem]) -> list[ParsedItem]:
        """智能去重"""
        seen_hashes = set()
        seen_titles = {}  # 标题相似度去重
        deduped = []
        
        for item in items:
            # 内容指纹去重
            if item.content_hash in seen_hashes:
                continue
            
            # 标题相似度去重（简单版：完全相同或小写相同）
            title_key = item.title.lower().strip()
            if title_key in seen_titles:
                continue
            
            seen_hashes.add(item.content_hash)
            seen_titles[title_key] = True
            deduped.append(item)
        
        return deduped
    
    async def _filter_existing(self, items: list[ParsedItem]) -> list[ParsedItem]:
        """过滤数据库中已存在的事件"""
        if not items:
            return []
        
        # 批量查询已存在的 content_hash
        hashes = [item.content_hash for item in items if item.content_hash]
        
        from app.models.event import Event
        from sqlalchemy import select
        
        result = await self.db.execute(
            select(Event.content_hash).where(Event.content_hash.in_(hashes))
        )
        existing_hashes = set(result.scalars().all())
        
        # 过滤
        new_items = [
            item for item in items
            if item.content_hash not in existing_hashes
        ]
        
        return new_items
```

---

## 七、AI 分析管线详细设计

### 7.1 分析管线架构

```
ParsedItem ────────────────────────────────────────────────┐
    │                                                       │
    ▼                                                       │
┌─────────────┐    ┌──────────────┐    ┌────────────────┐   │
│  Classifier │───▶│   Scorer     │───▶│   Embedder     │   │
│  主干/类别  │    │  重要性/情感  │    │   文本向量化    │   │
└─────────────┘    └──────────────┘    └────────────────┘   │
                                              │              │
                                              ▼              │
                                    ┌──────────────────┐     │
                                    │   Correlator     │◀────┘
                                    │   关联发现       │ (已有 events 的向量)
                                    └────────┬─────────┘
                                             │
                                             ▼
                                    ┌──────────────────┐
                                    │   LayoutEngine   │
                                    │   3D 坐标计算    │
                                    └──────────────────┘
```

### 7.2 分类器

```python
# app/analysis/classifier.py
import structlog
from openai import AsyncOpenAI
from app.config import settings

logger = structlog.get_logger()


class EventClassifier:
    """
    LLM 事件分类器
    
    将事件分类到:
    - trunk: llm | hardware | product
    - category: 子类别
    - subcategory: 更细粒度
    """
    
    SYSTEM_PROMPT = """你是一个 AI 领域事件分类专家。你需要将 AI 领域的事件分类到以下体系中：

## 三大主干 (trunk)
- **llm**: 大模型/算法相关
  - Transformer 架构（GPT, LLaMA, Claude, Gemini, 文心, 通义, Kimi, 智谱）
  - 强化学习（RLHF, DPO, 推理强化, Agent 强化学习）
  - 扩散模型（Stable Diffusion, Sora, Flux, Midjourney 算法层面）
  - 其他架构（Mamba/SSM, MoE, 小模型/端侧模型）
  
- **hardware**: 硬件/具身智能相关
  - 芯片（NVIDIA, Google TPU, 华为昇腾, AMD）
  - 机器人/具身智能（Tesla Optimus, Figure, Boston Dynamics, 宇树）
  - 端侧 AI（AI PC, AI 手机, Apple Intelligence）
  - 可穿戴设备（AI 眼镜, AR/VR）
  
- **product**: 产品/应用相关
  - 聊天助手（ChatGPT, Claude, Grok, 文心一言）
  - 内容生成（Midjourney, Sora, Suno, HeyGen）
  - 编程开发（GitHub Copilot, Cursor, Claude Code, Devin）
  - 企业/产业（RAG, Agent 平台, 行业大模型）
  - 开源生态（Hugging Face, Ollama, vLLM, LangChain）

## 分类规则
1. 如果事件涉及模型的算法/训练/架构改进 → llm
2. 如果事件涉及硬件发布/机器人/端侧部署 → hardware
3. 如果事件涉及产品发布/功能更新/用户可用 → product
4. 同一事件可能跨主干，选择最主要的

## 返回格式（严格 JSON）
{
  "trunk": "llm|hardware|product",
  "category": "子类别名称",
  "subcategory": "更细分类别",
  "confidence": 0.0-1.0
}"""

    def __init__(self):
        self.client = AsyncOpenAI(api_key=settings.openai_api_key)
    
    async def classify(self, title: str, summary: str) -> dict:
        """分类单个事件"""
        user_prompt = f"""请分类以下 AI 事件：

标题: {title}
摘要: {summary[:500]}
"""
        try:
            response = await self.client.chat.completions.create(
                model=settings.openai_model,
                messages=[
                    {"role": "system", "content": self.SYSTEM_PROMPT},
                    {"role": "user", "content": user_prompt},
                ],
                temperature=0.1,
                max_tokens=200,
                response_format={"type": "json_object"},
            )
            
            import json
            result = json.loads(response.choices[0].message.content)
            return result
            
        except Exception as e:
            logger.error("Classification failed", error=str(e), title=title[:50])
            return {
                "trunk": "product",  # 默认分类
                "category": "其他",
                "subcategory": "未分类",
                "confidence": 0.0,
            }
    
    async def classify_batch(self, items: list[tuple[str, str]]) -> list[dict]:
        """批量分类（并发）"""
        import asyncio
        
        tasks = [self.classify(title, summary) for title, summary in items]
        results = await asyncio.gather(*tasks, return_exceptions=True)
        
        return [
            r if not isinstance(r, Exception) else {
                "trunk": "product", "category": "其他", "subcategory": "未分类", "confidence": 0.0
            }
            for r in results
        ]
```

### 7.3 评分器

```python
# app/analysis/scorer.py
from openai import AsyncOpenAI
from app.config import settings
import structlog

logger = structlog.get_logger()


class EventScorer:
    """
    LLM 事件评分器
    
    评分维度:
    - importance: 1-10（对 AI 发展的重要性）
    - sentiment: -1 到 +1（正面/负面情感）
    - milestone_level: S/A/B/C/D（里程碑等级）
    """
    
    SYSTEM_PROMPT = """你是一个 AI 领域事件评分专家。请对以下事件进行评分。

## 评分维度

### 重要性 (importance): 1-10
- 9-10: 划时代事件（GPT-4 发布、Sora 发布、重大突破）
- 7-8: 重要进展（主要模型更新、重大产品发布）
- 5-6: 有意义的进展（次要更新、新功能）
- 3-4: 一般事件（小更新、常规发布）
- 1-2: 边缘事件（小众更新、非核心变化）

### 情感 (sentiment): -1 到 +1
- +0.7 ~ +1.0: 非常正面（重大突破、性能飞跃）
- +0.3 ~ +0.7: 正面（改进、新功能）
- -0.3 ~ +0.3: 中性（常规更新、信息性发布）
- -0.7 ~ -0.3: 负面（限制、争议）
- -1.0 ~ -0.7: 非常负面（重大失败、安全问题）

### 里程碑等级 (milestone_level): S/A/B/C/D
- S: 划时代里程碑（每年 1-3 个）
- A: 重要里程碑（每月 1-3 个）
- B: 有意义的进展（每周若干）
- C: 常规更新
- D: 边缘事件

## 返回格式（严格 JSON）
{
  "importance": 7.5,
  "sentiment": 0.6,
  "milestone_level": "A",
  "reasoning": "简短说明评分理由"
}"""

    def __init__(self):
        self.client = AsyncOpenAI(api_key=settings.openai_api_key)
    
    async def score(self, title: str, summary: str) -> dict:
        """评分单个事件"""
        user_prompt = f"请评分以下 AI 事件：\n\n标题: {title}\n摘要: {summary[:500]}"
        
        try:
            response = await self.client.chat.completions.create(
                model=settings.openai_model,
                messages=[
                    {"role": "system", "content": self.SYSTEM_PROMPT},
                    {"role": "user", "content": user_prompt},
                ],
                temperature=0.1,
                max_tokens=200,
                response_format={"type": "json_object"},
            )
            
            import json
            return json.loads(response.choices[0].message.content)
            
        except Exception as e:
            logger.error("Scoring failed", error=str(e))
            return {"importance": 5.0, "sentiment": 0.0, "milestone_level": "C", "reasoning": "评分失败"}
```

### 7.4 关联发现器

```python
# app/analysis/correlator.py
import numpy as np
from openai import AsyncOpenAI
from app.config import settings
import structlog

logger = structlog.get_logger()


class EventCorrelator:
    """
    事件关联发现器
    
    两步法:
    1. 向量相似度筛选 — 快速找到候选关联对
    2. LLM 精判 — 确认关联类型和强度
    """
    
    RELATION_TYPES = {
        "tech_support": "技术支撑 — 大模型为产品/硬件提供技术基础",
        "demand_driven": "需求驱动 — 产品/硬件需求驱动大模型发展",
        "co_evolution": "协同进化 — 硬件+算法互相促进",
        "competition": "竞争关系 — 同类产品/模型竞争",
        "derivation": "衍生关系 — 一个事件衍生出另一个",
    }
    
    def __init__(self):
        self.client = AsyncOpenAI(api_key=settings.openai_api_key)
    
    async def find_connections(
        self,
        new_events: list[dict],      # 新事件（含 embedding）
        existing_events: list[dict],  # 已有事件（含 embedding）
        similarity_threshold: float = 0.75,
    ) -> list[dict]:
        """发现新事件与已有事件之间的关联"""
        
        # Step 1: 向量相似度筛选
        candidates = self._find_similar_pairs(
            new_events, existing_events, similarity_threshold
        )
        
        logger.info("Found candidates", count=len(candidates))
        
        # Step 2: LLM 精判（并发）
        import asyncio
        tasks = [
            self._judge_relation(event_a, event_b, similarity)
            for event_a, event_b, similarity in candidates
        ]
        results = await asyncio.gather(*tasks, return_exceptions=True)
        
        # 过滤有效关联
        connections = []
        for (event_a, event_b, sim), result in zip(candidates, results):
            if isinstance(result, Exception):
                continue
            if result.get("is_related", False):
                connections.append({
                    "source_event_id": event_a["id"],
                    "target_event_id": event_b["id"],
                    "relation_type": result["relation_type"],
                    "strength": result["strength"],
                    "description": result.get("description", ""),
                })
        
        logger.info("Confirmed connections", count=len(connections))
        return connections
    
    def _find_similar_pairs(
        self,
        new_events: list[dict],
        existing_events: list[dict],
        threshold: float,
    ) -> list[tuple[dict, dict, float]]:
        """基于向量相似度快速筛选候选对"""
        if not new_events or not existing_events:
            return []
        
        new_embeddings = np.array([e["embedding"] for e in new_events])
        existing_embeddings = np.array([e["embedding"] for e in existing_events])
        
        # 归一化
        new_norm = new_embeddings / np.linalg.norm(new_embeddings, axis=1, keepdims=True)
        existing_norm = existing_embeddings / np.linalg.norm(existing_embeddings, axis=1, keepdims=True)
        
        # 余弦相似度矩阵
        similarity_matrix = new_norm @ existing_norm.T
        
        candidates = []
        for i in range(len(new_events)):
            for j in range(len(existing_events)):
                sim = similarity_matrix[i][j]
                if sim >= threshold:
                    # 不跨同一事件
                    if new_events[i]["id"] != existing_events[j]["id"]:
                        candidates.append((new_events[i], existing_events[j], float(sim)))
        
        # 按相似度降序
        candidates.sort(key=lambda x: x[2], reverse=True)
        return candidates[:100]  # 最多处理 100 对
    
    async def _judge_relation(
        self, event_a: dict, event_b: dict, similarity: float
    ) -> dict:
        """LLM 判断两个事件是否有关联"""
        prompt = f"""请判断以下两个 AI 事件是否有关联：

事件 A: {event_a['title']}
摘要: {event_a.get('summary', '')[:200]}

事件 B: {event_b['title']}
摘要: {event_b.get('summary', '')[:200]}

向量相似度: {similarity:.3f}

关联类型说明:
- tech_support: 技术支撑 — 一个为另一个提供技术基础
- demand_driven: 需求驱动 — 一个的需求推动了另一个的发展
- co_evolution: 协同进化 — 两者互相促进
- competition: 竞争关系 — 两者是竞品
- derivation: 衍生关系 — 一个从另一个衍生出来

返回 JSON:
{{
  "is_related": true/false,
  "relation_type": "tech_support|demand_driven|co_evolution|competition|derivation",
  "strength": 0.0-1.0,
  "description": "简短描述关联"
}}"""
        
        try:
            response = await self.client.chat.completions.create(
                model=settings.openai_model,
                messages=[
                    {"role": "user", "content": prompt},
                ],
                temperature=0.1,
                max_tokens=200,
                response_format={"type": "json_object"},
            )
            
            import json
            return json.loads(response.choices[0].message.content)
        except Exception as e:
            return {"is_related": False}
```

### 7.5 3D 布局引擎

```python
# app/analysis/layout_engine.py
import numpy as np
from datetime import datetime
from dataclasses import dataclass
import structlog

logger = structlog.get_logger()


@dataclass
class LayoutNode:
    """布局节点"""
    id: str
    position: tuple[float, float, float]  # (x, y, z)
    size: float
    color: str
    shape: str


@dataclass
class TreeLayout:
    """3D 树布局结果"""
    nodes: list[LayoutNode]
    generated_at: datetime


class TreeLayoutEngine:
    """
    3D 生命树布局引擎
    
    坐标轴:
    - X 轴: 时间（2023.03 → 2026，从左到右）
    - Y 轴: 主干（llm=-15, product=0, hardware=+15）
    - Z 轴: 重要性（越高越大）
    
    算法:
    1. 初始位置：基于时间/主干/重要性
    2. 分叉偏移：树形展开，避免重叠
    3. Force-directed 微调：节点间排斥 + 连线吸引
    """
    
    # 时间范围
    TIME_START = datetime(2023, 3, 1)
    TIME_END = datetime(2026, 12, 31)
    X_RANGE = (0.0, 100.0)
    
    # 主干 Y 轴基位
    TRUNK_Y = {
        "llm": -15.0,
        "product": 0.0,
        "hardware": 15.0,
    }
    
    # 子类别 Y 轴偏移
    CATEGORY_OFFSET = {
        # LLM 子类别
        "Transformer": -3, "强化学习": -1, "扩散模型": 1, "其他架构": 3,
        # Hardware 子类别
        "芯片": -3, "机器人": -1, "端侧AI": 1, "可穿戴": 3,
        # Product 子类别
        "聊天助手": -4, "内容生成": -2, "编程开发": 0, "企业应用": 2, "开源生态": 4,
    }
    
    # 形状映射
    SHAPE_MAP = {
        "paper": "sphere",
        "product": "cube",
        "hardware": "octahedron",
        "news": "diamond",
        "blog": "sphere",
        "repository": "cube",
    }
    
    # 颜色映射
    COLOR_MAP = {
        "llm": "#3b82f6",
        "hardware": "#f97316",
        "product": "#22c55e",
    }
    
    def __init__(
        self,
        force_iterations: int = 50,
        min_node_distance: float = 2.0,
    ):
        self.force_iterations = force_iterations
        self.min_node_distance = min_node_distance
    
    def compute(self, events: list[dict]) -> TreeLayout:
        """计算完整 3D 布局"""
        logger.info("Computing tree layout", event_count=len(events))
        
        # Step 1: 初始位置计算
        nodes = []
        for event in events:
            pos = self._initial_position(event)
            size = self._importance_to_size(event.get("importance", 5))
            shape = self.SHAPE_MAP.get(event.get("content_type", "news"), "sphere")
            color = self.COLOR_MAP.get(event.get("trunk", "product"), "#22c55e")
            
            nodes.append({
                "id": event["id"],
                "position": list(pos),
                "size": size,
                "color": color,
                "shape": shape,
                "importance": event.get("importance", 5),
                "trunk": event.get("trunk", "product"),
            })
        
        # Step 2: 分叉展开 — 树形分布
        nodes = self._apply_branch_spread(nodes)
        
        # Step 3: Force-directed 微调
        nodes = self._force_directed_relaxation(nodes)
        
        # 转换为 LayoutNode
        layout_nodes = [
            LayoutNode(
                id=n["id"],
                position=tuple(n["position"]),
                size=n["size"],
                color=n["color"],
                shape=n["shape"],
            )
            for n in nodes
        ]
        
        logger.info("Layout computed", node_count=len(layout_nodes))
        return TreeLayout(nodes=layout_nodes, generated_at=datetime.utcnow())
    
    def _initial_position(self, event: dict) -> tuple[float, float, float]:
        """计算初始位置"""
        # X: 时间
        date = event.get("date")
        if isinstance(date, str):
            date = datetime.fromisoformat(date)
        x = self._time_to_x(date)
        
        # Y: 主干 + 子类别偏移
        trunk = event.get("trunk", "product")
        y_base = self.TRUNK_Y.get(trunk, 0)
        category = event.get("category", "")
        y_offset = self.CATEGORY_OFFSET.get(category, 0)
        y = y_base + y_offset
        
        # Z: 重要性 → 高度
        importance = event.get("importance", 5)
        z = self._importance_to_z(importance)
        
        return (x, y, z)
    
    def _time_to_x(self, date: datetime) -> float:
        """时间 → X 坐标"""
        total_days = (self.TIME_END - self.TIME_START).days
        elapsed_days = (date - self.TIME_START).days
        ratio = max(0, min(1, elapsed_days / total_days))
        return self.X_RANGE[0] + ratio * (self.X_RANGE[1] - self.X_RANGE[0])
    
    def _importance_to_z(self, importance: float) -> float:
        """重要性 → Z 轴高度"""
        # 1-10 → 0-40
        return max(0, (importance - 1) / 9 * 40)
    
    def _importance_to_size(self, importance: float) -> float:
        """重要性 → 节点大小"""
        # 1-10 → 0.3-2.0
        return 0.3 + (importance - 1) / 9 * 1.7
    
    def _apply_branch_spread(self, nodes: list[dict]) -> list[dict]:
        """树形分叉展开 — 避免重叠"""
        # 按 X 坐标排序，同 X 区域的节点在 Y 方向分散
        nodes.sort(key=lambda n: n["position"][0])
        
        # 滑动窗口，检测局部密集
        window_size = 5
        for i in range(len(nodes)):
            start = max(0, i - window_size)
            end = min(len(nodes), i + window_size + 1)
            window = nodes[start:end]
            
            # 计算 Y 方向的排斥力
            y_pos = nodes[i]["position"][1]
            for other in window:
                if other["id"] == nodes[i]["id"]:
                    continue
                other_y = other["position"][1]
                diff = y_pos - other_y
                if abs(diff) < self.min_node_distance:
                    # 推开
                    push = (self.min_node_distance - abs(diff)) * 0.3
                    if diff >= 0:
                        nodes[i]["position"][1] += push
                    else:
                        nodes[i]["position"][1] -= push
        
        return nodes
    
    def _force_directed_relaxation(self, nodes: list[dict]) -> list[dict]:
        """力导向布局微调"""
        if len(nodes) < 2:
            return nodes
        
        positions = np.array([n["position"] for n in nodes])
        
        for iteration in range(self.force_iterations):
            forces = np.zeros_like(positions)
            
            # 排斥力 — 所有节点之间
            for i in range(len(positions)):
                for j in range(i + 1, len(positions)):
                    diff = positions[i] - positions[j]
                    dist = np.linalg.norm(diff)
                    if dist < 0.1:
                        diff = np.random.randn(3) * 0.1
                        dist = np.linalg.norm(diff)
                    
                    if dist < self.min_node_distance * 3:
                        force = diff / (dist ** 2) * 0.5
                        forces[i] += force
                        forces[j] -= force
            
            # 应用力（限制步长）
            max_step = 0.5 * (1 - iteration / self.force_iterations)
            for i in range(len(positions)):
                step = np.clip(forces[i], -max_step, max_step)
                positions[i] += step
            
            # 约束范围
            positions[:, 0] = np.clip(positions[:, 0], 0, 100)   # X
            positions[:, 1] = np.clip(positions[:, 1], -25, 25)   # Y
            positions[:, 2] = np.clip(positions[:, 2], 0, 50)     # Z
        
        # 更新节点位置
        for i, node in enumerate(nodes):
            node["position"] = positions[i].tolist()
        
        return nodes
```

---

## 八、Celery 任务设计

### 8.1 定时调度

```python
# app/crawlers/scheduler.py
from celery import Celery
from celery.schedules import crontab
from app.config import settings

celery_app = Celery(
    "ai_evolution",
    broker=settings.celery_broker_url,
    backend=settings.celery_result_backend,
)

celery_app.conf.update(
    # 序列化
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    
    # 时区
    timezone="Asia/Shanghai",
    enable_utc=True,
    
    # 任务路由
    task_routes={
        "app.tasks.crawl_task.*": {"queue": "crawl"},
        "app.tasks.analysis_task.*": {"queue": "analysis"},
        "app.tasks.layout_task.*": {"queue": "layout"},
    },
    
    # 任务限制
    task_soft_time_limit=3600,   # 1 小时软限制
    task_time_limit=7200,        # 2 小时硬限制
    
    # 结果过期
    result_expires=86400,        # 24 小时
)

# ═══════════════════════════════════════════
# 定时调度配置
# ═══════════════════════════════════════════
celery_app.conf.beat_schedule = {
    # 每周五凌晨 00:00 — 全量爬取
    "weekly-full-crawl": {
        "task": "app.tasks.crawl_task.run_weekly_crawl",
        "schedule": crontab(hour=0, minute=0, day_of_week=5),
        "options": {"queue": "crawl"},
    },
    
    # 每天 06:30 — 增量爬取（仅 T1 源）
    "daily-incremental-crawl": {
        "task": "app.tasks.crawl_task.run_daily_crawl",
        "schedule": crontab(hour=6, minute=30),
        "options": {"queue": "crawl"},
    },
    
    # 每周六 03:00 — 数据库维护
    "weekly-maintenance": {
        "task": "app.tasks.maintenance_task.run_maintenance",
        "schedule": crontab(hour=3, minute=0, day_of_week=6),
        "options": {"queue": "layout"},
    },
}
```

### 8.2 核心任务实现

```python
# app/tasks/crawl_task.py
import uuid
from datetime import datetime, timedelta, timezone
from celery import chain, chord
from app.crawlers.scheduler import celery_app
from app.crawlers.registry import CrawlerRegistry
from app.crawlers.pipeline import CrawlPipeline
import structlog

logger = structlog.get_logger()


@celery_app.task(
    name="app.tasks.crawl_task.run_weekly_crawl",
    bind=True,
    max_retries=3,
    default_retry_delay=3600,
)
def run_weekly_crawl(self):
    """
    每周五凌晨全量爬取任务
    
    流程:
    1. 获取所有爬虫
    2. 执行爬取管线
    3. AI 分析（链式任务）
    4. 入库
    5. 重算布局
    6. 通知前端
    """
    crawl_id = str(uuid.uuid4())
    logger.info("🌿 Starting weekly full crawl", crawl_id=crawl_id)
    
    try:
        # 获取过去 7 天的数据
        since = datetime.now(timezone.utc) - timedelta(days=7)
        
        # 获取所有爬虫
        all_crawlers = CrawlerRegistry.get_all()
        
        # 使用 chord 编排任务链:
        # 1. 并行爬取 → 2. 分析 → 3. 布局 → 4. 通知
        workflow = chain(
            # Step 1: 执行爬取（内部并行）
            execute_crawl.s(crawl_id, [c.name for c in all_crawlers], since.isoformat()),
            
            # Step 2: AI 分析
            run_analysis.s(crawl_id),
            
            # Step 3: 保存 + 重算布局
            save_and_layout.s(crawl_id),
            
            # Step 4: 通知前端
            notify_update.si(crawl_id),
        )
        
        result = workflow.apply_async()
        
        return {
            "crawl_id": crawl_id,
            "workflow_id": str(result.id),
            "crawlers": [c.name for c in all_crawlers],
        }
        
    except Exception as exc:
        logger.error("Weekly crawl failed", error=str(exc), crawl_id=crawl_id)
        raise self.retry(exc=exc)


@celery_app.task(name="app.tasks.crawl_task.run_daily_crawl")
def run_daily_crawl():
    """每天增量爬取 — 仅第一梯队数据源"""
    crawl_id = str(uuid.uuid4())
    since = datetime.now(timezone.utc) - timedelta(days=1)
    
    tier1_crawlers = CrawlerRegistry.get_tier_1()
    
    workflow = chain(
        execute_crawl.s(crawl_id, [c.name for c in tier1_crawlers], since.isoformat()),
        run_analysis.s(crawl_id),
        save_and_layout.s(crawl_id),
        notify_update.si(crawl_id),
    )
    
    return workflow.apply_async()


@celery_app.task(name="app.tasks.crawl_task.execute_crawl")
def execute_crawl(crawl_ids, crawler_names, since_iso):
    """执行爬虫（Celery 任务）"""
    import asyncio
    
    since = datetime.fromisoformat(since_iso)
    crawlers = [CrawlerRegistry.get(name) for name in crawler_names]
    crawlers = [c for c in crawlers if c is not None]
    
    async def _run():
        from app.database import async_session_factory
        async with async_session_factory() as session:
            pipeline = CrawlPipeline(session)
            result = await pipeline.run(crawlers, since)
            return {
                "crawl_id": result.crawl_id,
                "new_items": [
                    {
                        "title": item.title,
                        "summary": item.summary,
                        "url": item.url,
                        "date": item.date.isoformat(),
                        "source": item.source,
                        "source_id": item.source_id,
                        "tags": item.tags,
                        "content_type": item.content_type,
                        "content_hash": item.content_hash,
                        "metadata": item.metadata,
                    }
                    for item in result.new_items
                ],
                "stats": result.source_stats,
            }
    
    return asyncio.run(_run())


@celery_app.task(name="app.tasks.crawl_task.run_analysis")
def run_analysis(crawl_result, crawl_id):
    """AI 分析管线"""
    import asyncio
    
    new_items = crawl_result.get("new_items", [])
    if not new_items:
        return crawl_result
    
    async def _analyze():
        from app.analysis.pipeline import AnalysisPipeline
        pipeline = AnalysisPipeline()
        analyzed = await pipeline.process(new_items)
        return analyzed
    
    analyzed_items = asyncio.run(_analyze())
    crawl_result["analyzed_items"] = analyzed_items
    return crawl_result


@celery_app.task(name="app.tasks.crawl_task.save_and_layout")
def save_and_layout(crawl_result, crawl_id):
    """保存到数据库 + 重算布局"""
    import asyncio
    
    analyzed = crawl_result.get("analyzed_items", [])
    if not analyzed:
        return crawl_result
    
    async def _save():
        from app.database import async_session_factory
        from app.services.event_service import EventService
        
        async with async_session_factory() as session:
            service = EventService(session)
            saved = await service.bulk_create(analyzed, crawl_id)
            
            # 重算布局
            from app.services.tree_service import TreeService
            tree_service = TreeService(session)
            await tree_service.recalculate_layout()
            
            return {"saved_count": len(saved)}
    
    result = asyncio.run(_save())
    crawl_result["save_result"] = result
    return crawl_result


@celery_app.task(name="app.tasks.crawl_task.notify_update")
def notify_update(crawl_result, crawl_id):
    """通知前端更新"""
    from app.services.notification_service import NotificationService
    
    service = NotificationService()
    service.broadcast_update({
        "type": "crawl_completed",
        "crawl_id": crawl_id,
        "new_count": crawl_result.get("save_result", {}).get("saved_count", 0),
    })
    
    return crawl_result
```

---

## 九、API 设计（详细）

### 9.1 完整 API 列表

| 方法 | 路径 | 说明 | 认证 |
|------|------|------|------|
| `GET` | `/api/v1/events` | 事件列表（分页/过滤/搜索） | 否 |
| `GET` | `/api/v1/events/:id` | 事件详情 + 关联事件 | 否 |
| `GET` | `/api/v1/events/search` | 全文搜索事件 | 否 |
| `GET` | `/api/v1/tree` | 3D 生命树布局数据 | 否 |
| `GET` | `/api/v1/tree/:date` | 指定日期的树快照 | 否 |
| `GET` | `/api/v1/tree/stats` | 树统计数据 | 否 |
| `GET` | `/api/v1/timeline` | 时间轴数据（按月聚合） | 否 |
| `GET` | `/api/v1/connections` | 关联关系列表 | 否 |
| `GET` | `/api/v1/connections/:event_id` | 某事件的关联 | 否 |
| `GET` | `/api/v1/crawl-logs` | 爬虫日志列表 | 管理 |
| `POST` | `/api/v1/admin/trigger-crawl` | 手动触发爬虫 | 管理 |
| `POST` | `/api/v1/admin/recalculate-layout` | 手动重算布局 | 管理 |
| `GET` | `/api/v1/health` | 健康检查 | 否 |
| `WS` | `/ws/tree` | 树数据实时更新 | 否 |

### 9.2 核心 API 实现

```python
# app/api/v1/tree.py
from fastapi import APIRouter, Query, Depends
from datetime import date
from typing import Optional
from app.schemas.api import ApiResponse
from app.schemas.tree import TreeResponse, TreeNodeSchema, ConnectionSchema
from app.services.tree_service import TreeService
from app.api.deps import get_db

router = APIRouter(prefix="/tree", tags=["Tree"])


@router.get("", response_model=ApiResponse[TreeResponse])
async def get_tree(
    trunk: Optional[str] = Query(None, enum=["llm", "hardware", "product"],
                                  description="过滤主干"),
    min_importance: float = Query(1.0, ge=1.0, le=10.0,
                                   description="最低重要性"),
    start_date: Optional[date] = Query(None, description="开始日期"),
    end_date: Optional[date] = Query(None, description="结束日期"),
    limit: int = Query(500, le=1000, description="最大返回数"),
    include_connections: bool = Query(True, description="是否包含关联"),
    db=Depends(get_db),
):
    """
    获取 3D 生命树完整布局数据
    
    前端拿到此数据后直接渲染 Three.js 场景，无需额外计算。
    
    返回:
    - nodes: 所有节点（含 3D 坐标、大小、颜色、形状）
    - connections: 关联连线（含类型、强度、颜色）
    """
    service = TreeService(db)
    
    tree_data = await service.get_layout(
        trunk_filter=trunk,
        min_importance=min_importance,
        date_range=(start_date, end_date),
        limit=limit,
        include_connections=include_connections,
    )
    
    return ApiResponse(
        success=True,
        data=tree_data,
        meta={
            "total_nodes": len(tree_data.nodes),
            "total_connections": len(tree_data.connections),
            "last_updated": tree_data.generated_at,
        }
    )


@router.get("/stats", response_model=ApiResponse)
async def get_tree_stats(db=Depends(get_db)):
    """获取树的统计信息"""
    service = TreeService(db)
    stats = await service.get_stats()
    
    return ApiResponse(success=True, data=stats)


@router.get("/{snapshot_date}", response_model=ApiResponse[TreeResponse])
async def get_tree_snapshot(
    snapshot_date: date,
    db=Depends(get_db),
):
    """获取指定日期的树快照（历史回溯）"""
    service = TreeService(db)
    snapshot = await service.get_snapshot(snapshot_date)
    
    if not snapshot:
        return ApiResponse(success=False, error="Snapshot not found")
    
    return ApiResponse(success=True, data=snapshot)
```

```python
# app/api/v1/events.py
from fastapi import APIRouter, Query, Depends, Path
from typing import Optional
from uuid import UUID
from app.schemas.api import ApiResponse, PaginatedResponse
from app.schemas.event import EventDetailResponse
from app.services.event_service import EventService
from app.api.deps import get_db

router = APIRouter(prefix="/events", tags=["Events"])


@router.get("", response_model=PaginatedResponse)
async def list_events(
    trunk: Optional[str] = Query(None, enum=["llm", "hardware", "product"]),
    category: Optional[str] = Query(None),
    min_importance: float = Query(1.0, ge=1.0, le=10.0),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    sort_by: str = Query("date", enum=["date", "importance", "created_at"]),
    sort_order: str = Query("desc", enum=["asc", "desc"]),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    db=Depends(get_db),
):
    """获取事件列表（分页、过滤、排序）"""
    service = EventService(db)
    
    result = await service.list_events(
        trunk=trunk,
        category=category,
        min_importance=min_importance,
        start_date=start_date,
        end_date=end_date,
        sort_by=sort_by,
        sort_order=sort_order,
        page=page,
        page_size=page_size,
    )
    
    return PaginatedResponse(
        success=True,
        data=result["items"],
        meta={
            "total": result["total"],
            "page": page,
            "page_size": page_size,
            "total_pages": (result["total"] + page_size - 1) // page_size,
        }
    )


@router.get("/search", response_model=PaginatedResponse)
async def search_events(
    q: str = Query(..., min_length=1, description="搜索关键词"),
    trunk: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db=Depends(get_db),
):
    """全文搜索事件"""
    service = EventService(db)
    result = await service.search(q, trunk=trunk, page=page, page_size=page_size)
    
    return PaginatedResponse(
        success=True,
        data=result["items"],
        meta={"total": result["total"], "page": page, "page_size": page_size},
    )


@router.get("/{event_id}", response_model=ApiResponse[EventDetailResponse])
async def get_event(
    event_id: UUID = Path(...),
    db=Depends(get_db),
):
    """获取事件详情 + 关联事件"""
    service = EventService(db)
    
    event = await service.get_by_id(event_id)
    if not event:
        return ApiResponse(success=False, error="Event not found")
    
    related = await service.get_related_events(event_id)
    
    return ApiResponse(
        success=True,
        data=EventDetailResponse(
            event=event,
            related_events=related,
        )
    )
```

### 9.3 WebSocket 实时推送

```python
# app/api/websocket/manager.py
from fastapi import WebSocket
from typing import Dict, Set
import asyncio
import structlog
import json

logger = structlog.get_logger()


class ConnectionManager:
    """WebSocket 连接管理器"""
    
    def __init__(self):
        self._connections: Dict[str, WebSocket] = {}
        self._subscriptions: Dict[str, Set[str]] = {}  # channel -> set of connection_ids
    
    async def connect(self, websocket: WebSocket, connection_id: str):
        await websocket.accept()
        self._connections[connection_id] = websocket
        logger.info("WS connected", connection_id=connection_id, total=len(self._connections))
    
    def disconnect(self, connection_id: str):
        self._connections.pop(connection_id, None)
        for subs in self._subscriptions.values():
            subs.discard(connection_id)
        logger.info("WS disconnected", connection_id=connection_id, total=len(self._connections))
    
    async def broadcast(self, channel: str, data: dict):
        """广播消息到频道"""
        message = json.dumps({"channel": channel, "data": data})
        
        subscribers = self._subscriptions.get(channel, set())
        
        # 同时广播到所有连接（全局频道）
        all_connections = set(self._connections.keys())
        targets = subscribers | all_connections
        
        tasks = []
        for conn_id in targets:
            ws = self._connections.get(conn_id)
            if ws:
                tasks.append(self._send_safe(ws, message, conn_id))
        
        if tasks:
            await asyncio.gather(*tasks)
    
    async def _send_safe(self, ws: WebSocket, message: str, conn_id: str):
        try:
            await ws.send_text(message)
        except Exception:
            self.disconnect(conn_id)


# 全局实例
ws_manager = ConnectionManager()
```

```python
# app/api/websocket/tree_ws.py
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from app.api.websocket.manager import ws_manager
import uuid
import asyncio
import structlog

logger = structlog.get_logger()
router = APIRouter()


@router.websocket("/ws/tree")
async def tree_websocket(websocket: WebSocket):
    """
    树数据实时更新 WebSocket
    
    推送类型:
    - new_nodes: 新节点出现（生长动画）
    - new_connections: 新关联连线
    - layout_updated: 布局重算完成
    - crawl_completed: 爬取完成通知
    - heartbeat: 心跳保活
    """
    connection_id = str(uuid.uuid4())
    await ws_manager.connect(websocket, connection_id)
    
    try:
        # 发送欢迎消息
        await websocket.send_json({
            "channel": "system",
            "data": {
                "type": "connected",
                "connection_id": connection_id,
                "message": "Connected to AI Evolution tree updates",
            }
        })
        
        # 心跳循环
        while True:
            try:
                # 等待客户端消息或超时
                data = await asyncio.wait_for(
                    websocket.receive_text(),
                    timeout=30.0,
                )
                
                # 处理客户端消息（如订阅特定频道）
                import json
                msg = json.loads(data)
                if msg.get("type") == "subscribe":
                    channel = msg.get("channel")
                    if channel:
                        ws_manager._subscriptions.setdefault(channel, set()).add(connection_id)
                
            except asyncio.TimeoutError:
                # 发送心跳
                await websocket.send_json({
                    "channel": "system",
                    "data": {"type": "heartbeat"}
                })
    
    except WebSocketDisconnect:
        ws_manager.disconnect(connection_id)
    except Exception as e:
        logger.error("WS error", error=str(e), connection_id=connection_id)
        ws_manager.disconnect(connection_id)
```

---

## 十、Docker 部署配置

### 10.1 Docker Compose

```yaml
# docker/docker-compose.yml
version: '3.9'

services:
  # ═══════════════════════════════════════
  # FastAPI 后端
  # ═══════════════════════════════════════
  api:
    build:
      context: ..
      dockerfile: docker/Dockerfile
    container_name: ai-evolution-api
    ports:
      - "8000:8000"
    environment:
      - ENVIRONMENT=production
      - DATABASE_URL=postgresql+asyncpg://ai_user:${DB_PASSWORD}@db:5432/ai_evolution
      - REDIS_URL=redis://redis:6379/0
      - CELERY_BROKER_URL=redis://redis:6379/1
      - CELERY_RESULT_BACKEND=redis://redis:6379/2
      - OPENAI_API_KEY=${OPENAI_API_KEY}
      - SECRET_KEY=${SECRET_KEY}
    depends_on:
      db:
        condition: service_healthy
      redis:
        condition: service_healthy
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8000/api/v1/health"]
      interval: 30s
      timeout: 10s
      retries: 3
    restart: unless-stopped
    volumes:
      - app_data:/app/data
    networks:
      - backend

  # ═══════════════════════════════════════
  # Celery Worker — 执行爬虫 & 分析
  # ═══════════════════════════════════════
  celery-worker:
    build:
      context: ..
      dockerfile: docker/Dockerfile
    container_name: ai-evolution-worker
    command: >
      celery -A app.crawlers.scheduler worker
      --loglevel=info
      --concurrency=4
      --queues=crawl,analysis,layout
      --max-tasks-per-child=100
    environment:
      - ENVIRONMENT=production
      - DATABASE_URL=postgresql+asyncpg://ai_user:${DB_PASSWORD}@db:5432/ai_evolution
      - REDIS_URL=redis://redis:6379/0
      - CELERY_BROKER_URL=redis://redis:6379/1
      - CELERY_RESULT_BACKEND=redis://redis:6379/2
      - OPENAI_API_KEY=${OPENAI_API_KEY}
      - SECRET_KEY=${SECRET_KEY}
    depends_on:
      - db
      - redis
    restart: unless-stopped
    volumes:
      - app_data:/app/data
    networks:
      - backend

  # ═══════════════════════════════════════
  # Celery Beat — 定时调度器
  # ═══════════════════════════════════════
  celery-beat:
    build:
      context: ..
      dockerfile: docker/Dockerfile
    container_name: ai-evolution-beat
    command: >
      celery -A app.crawlers.scheduler beat
      --loglevel=info
      --schedule=/tmp/celerybeat-schedule
    environment:
      - CELERY_BROKER_URL=redis://redis:6379/1
    depends_on:
      - redis
    restart: unless-stopped
    networks:
      - backend

  # ═══════════════════════════════════════
  # PostgreSQL + pgvector
  # ═══════════════════════════════════════
  db:
    image: pgvector/pgvector:pg15
    container_name: ai-evolution-db
    environment:
      POSTGRES_USER: ai_user
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      POSTGRES_DB: ai_evolution
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ai_user -d ai_evolution"]
      interval: 10s
      timeout: 5s
      retries: 5
    restart: unless-stopped
    networks:
      - backend
    deploy:
      resources:
        limits:
          memory: 2G

  # ═══════════════════════════════════════
  # Redis
  # ═══════════════════════════════════════
  redis:
    image: redis:7-alpine
    container_name: ai-evolution-redis
    ports:
      - "6379:6379"
    command: redis-server --appendonly yes --maxmemory 256mb --maxmemory-policy allkeys-lru
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5
    restart: unless-stopped
    networks:
      - backend

  # ═══════════════════════════════════════
  # Nginx 反向代理
  # ═══════════════════════════════════════
  nginx:
    image: nginx:alpine
    container_name: ai-evolution-nginx
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
      - ./ssl:/etc/nginx/ssl:ro
    depends_on:
      - api
    restart: unless-stopped
    networks:
      - backend
      - frontend

volumes:
  pgdata:
    driver: local
  redis_data:
    driver: local
  app_data:
    driver: local

networks:
  backend:
    driver: bridge
  frontend:
    driver: bridge
```

### 10.2 Dockerfile

```dockerfile
# docker/Dockerfile
FROM python:3.12-slim AS base

# 系统依赖
RUN apt-get update && apt-get install -y \
    curl \
    build-essential \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# 安装 uv
COPY --from=ghcr.io/astral-sh/uv:latest /uv /usr/local/bin/uv

WORKDIR /app

# 依赖安装
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev

# 应用代码
COPY . .

# 非 root 用户
RUN useradd -m appuser
USER appuser

# 健康检查
HEALTHCHECK --interval=30s --timeout=10s --retries=3 \
    CMD curl -f http://localhost:8000/api/v1/health || exit 1

EXPOSE 8000

CMD ["uv", "run", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "4"]
```

---

## 十一、种子数据（初始里程碑）

```python
# scripts/seed_data.py
"""
手动补充 2023.03 以来的关键 AI 里程碑
确保即使爬虫数据不足，树也有基本形态
"""

MILESTONES = [
    # ═══ 2023 ═══
    {
        "title": "GPT-4 发布",
        "date": "2023-03-14",
        "source": "manual",
        "trunk": "llm",
        "category": "Transformer",
        "subcategory": "GPT系列",
        "importance": 9.5,
        "sentiment": 0.8,
        "milestone_level": "S",
        "summary": "OpenAI 发布 GPT-4，支持多模态输入，大幅提升推理能力",
        "url": "https://openai.com/research/gpt-4",
        "tags": ["gpt-4", "openai", "multimodal"],
    },
    {
        "title": "LLaMA 开源发布",
        "date": "2023-02-24",
        "source": "manual",
        "trunk": "llm",
        "category": "Transformer",
        "subcategory": "LLaMA系列",
        "importance": 9.0,
        "sentiment": 0.9,
        "milestone_level": "S",
        "summary": "Meta 开源 LLaMA，引爆开源大模型生态",
        "url": "https://ai.meta.com/blog/large-language-model-llama-meta-ai/",
        "tags": ["llama", "meta", "open-source"],
    },
    {
        "title": "Claude 2 发布",
        "date": "2023-07-11",
        "source": "manual",
        "trunk": "llm",
        "category": "Transformer",
        "subcategory": "Claude系列",
        "importance": 7.5,
        "sentiment": 0.6,
        "milestone_level": "A",
        "summary": "Anthropic 发布 Claude 2，100K 上下文窗口",
        "url": "https://www.anthropic.com/index/claude-2",
        "tags": ["claude", "anthropic"],
    },
    {
        "title": "NVIDIA H100 大规模出货",
        "date": "2023-05-01",
        "source": "manual",
        "trunk": "hardware",
        "category": "芯片",
        "subcategory": "NVIDIA",
        "importance": 8.5,
        "sentiment": 0.7,
        "milestone_level": "A",
        "summary": "NVIDIA H100 GPU 大规模出货，成为 AI 训练标准硬件",
        "url": "https://www.nvidia.com/en-us/data-center/h100/",
        "tags": ["nvidia", "h100", "gpu"],
    },
    {
        "title": "ChatGPT 达到 1 亿用户",
        "date": "2023-01-30",
        "source": "manual",
        "trunk": "product",
        "category": "聊天助手",
        "subcategory": "ChatGPT",
        "importance": 9.0,
        "sentiment": 0.9,
        "milestone_level": "S",
        "summary": "ChatGPT 成为史上增长最快的消费者应用",
        "url": "https://www.reuters.com/technology/chatgpt-sets-record-fastest-growing-user-base-analyst-note-2023-01-30/",
        "tags": ["chatgpt", "openai"],
    },
    
    # ═══ 2024 ═══
    {
        "title": "GPT-4o 发布",
        "date": "2024-05-13",
        "source": "manual",
        "trunk": "llm",
        "category": "Transformer",
        "subcategory": "GPT系列",
        "importance": 8.5,
        "sentiment": 0.8,
        "milestone_level": "A",
        "summary": "OpenAI 发布 GPT-4o，原生多模态、实时对话",
        "url": "https://openai.com/index/hello-gpt-4o/",
        "tags": ["gpt-4o", "openai", "multimodal"],
    },
    {
        "title": "Claude 3 Opus 发布",
        "date": "2024-03-04",
        "source": "manual",
        "trunk": "llm",
        "category": "Transformer",
        "subcategory": "Claude系列",
        "importance": 8.0,
        "sentiment": 0.7,
        "milestone_level": "A",
        "summary": "Anthropic 发布 Claude 3 家族（Opus/Sonnet/Haiku）",
        "url": "https://www.anthropic.com/news/claude-3-family",
        "tags": ["claude-3", "anthropic"],
    },
    {
        "title": "Sora 公布",
        "date": "2024-02-15",
        "source": "manual",
        "trunk": "llm",
        "category": "扩散模型",
        "subcategory": "视频生成",
        "importance": 9.0,
        "sentiment": 0.9,
        "milestone_level": "S",
        "summary": "OpenAI 公布 Sora 文生视频模型，震惊业界",
        "url": "https://openai.com/sora",
        "tags": ["sora", "openai", "video-generation"],
    },
    {
        "title": "Tesla Optimus 行走演示",
        "date": "2024-03-12",
        "source": "manual",
        "trunk": "hardware",
        "category": "机器人",
        "subcategory": "人形机器人",
        "importance": 7.5,
        "sentiment": 0.7,
        "milestone_level": "A",
        "summary": "Tesla Optimus 机器人展示自主行走和操控能力",
        "url": "https://www.tesla.com/AI",
        "tags": ["tesla", "optimus", "robot"],
    },
    {
        "title": "Cursor 爆发增长",
        "date": "2024-06-01",
        "source": "manual",
        "trunk": "product",
        "category": "编程开发",
        "subcategory": "Cursor",
        "importance": 7.0,
        "sentiment": 0.8,
        "milestone_level": "B",
        "summary": "AI 代码编辑器 Cursor 用户量爆发式增长",
        "url": "https://cursor.sh",
        "tags": ["cursor", "coding", "ide"],
    },
    
    # ═══ 2025 ═══
    {
        "title": "Claude 3.5 Sonnet 发布",
        "date": "2025-02-24",
        "source": "manual",
        "trunk": "llm",
        "category": "Transformer",
        "subcategory": "Claude系列",
        "importance": 8.0,
        "sentiment": 0.8,
        "milestone_level": "A",
        "summary": "Anthropic 发布 Claude 3.5 Sonnet，性价比巅峰",
        "url": "https://www.anthropic.com/news/claude-3-5-sonnet",
        "tags": ["claude", "anthropic"],
    },
    {
        "title": "NVIDIA B200 发布",
        "date": "2025-03-18",
        "source": "manual",
        "trunk": "hardware",
        "category": "芯片",
        "subcategory": "NVIDIA",
        "importance": 8.0,
        "sentiment": 0.6,
        "milestone_level": "A",
        "summary": "NVIDIA 发布 Blackwell B200 GPU，性能飞跃",
        "url": "https://www.nvidia.com/en-us/data-center/b200/",
        "tags": ["nvidia", "b200", "blackwell"],
    },
    {
        "title": "OpenAI o1 推理模型",
        "date": "2025-09-12",
        "source": "manual",
        "trunk": "llm",
        "category": "强化学习",
        "subcategory": "推理强化",
        "importance": 9.0,
        "sentiment": 0.9,
        "milestone_level": "S",
        "summary": "OpenAI 发布 o1 推理模型，Test-time compute 新范式",
        "url": "https://openai.com/o1",
        "tags": ["o1", "openai", "reasoning"],
    },
]
```

---

## 十二、监控与运维

### 12.1 健康检查端点

```python
# app/api/v1/health.py
from fastapi import APIRouter, Depends
from sqlalchemy import text
from app.api.deps import get_db, get_redis
from datetime import datetime

router = APIRouter(tags=["Health"])


@router.get("/health")
async def health_check(db=Depends(get_db), redis=Depends(get_redis)):
    """完整健康检查"""
    checks = {}
    
    # 数据库
    try:
        await db.execute(text("SELECT 1"))
        checks["database"] = "healthy"
    except Exception as e:
        checks["database"] = f"unhealthy: {str(e)}"
    
    # Redis
    try:
        await redis.ping()
        checks["redis"] = "healthy"
    except Exception as e:
        checks["redis"] = f"unhealthy: {str(e)}"
    
    # 最近一次爬取
    from app.models.crawl_log import CrawlLog
    from sqlalchemy import select
    result = await db.execute(
        select(CrawlLog).order_by(CrawlLog.started_at.desc()).limit(1)
    )
    last_crawl = result.scalar_one_or_none()
    checks["last_crawl"] = {
        "date": last_crawl.started_at.isoformat() if last_crawl else None,
        "status": last_crawl.status if last_crawl else None,
    }
    
    overall = "healthy" if all(
        v == "healthy" or (isinstance(v, dict) and v.get("status") == "success")
        for v in checks.values()
    ) else "degraded"
    
    return {
        "status": overall,
        "timestamp": datetime.utcnow().isoformat(),
        "checks": checks,
    }
```

### 12.2 关键监控指标

| 指标 | 告警阈值 | 说明 |
|------|---------|------|
| API 响应时间 | P95 > 500ms | 接口性能 |
| 爬虫成功率 | < 80% | 数据源可用性 |
| 分析任务队列 | > 100 待处理 | Celery 积压 |
| 数据库连接数 | > 80% 池大小 | 连接泄漏 |
| 磁盘使用率 | > 80% | 数据增长 |
| WebSocket 连接数 | > 1000 | 并发压力 |

---

## 十三、测试策略

| 测试类型 | 工具 | 覆盖范围 | 最低覆盖率 |
|----------|------|---------|-----------|
| **单元测试** | pytest | 工具函数、分类器、评分器、布局算法 | 80% |
| **集成测试** | pytest + httpx | API 端点、数据库操作、Celery 任务 | 70% |
| **爬虫测试** | pytest + responses | 各数据源解析、重试、降级 | 每个源至少 3 个 case |
| **E2E 测试** | pytest | 完整流程：爬取→分析→入库→API | 至少 1 个完整流程 |
| **性能测试** | locust | API 压力测试、WebSocket 并发 | — |

---

*文档版本: v2.0 | 创建时间: 2026-07-23 | AI Evolution 后端设计*
