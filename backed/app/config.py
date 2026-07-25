from pydantic_settings import BaseSettings
from pydantic import field_validator
from enum import Enum


class Environment(str, Enum):
    DEVELOPMENT = "development"
    STAGING = "staging"
    PRODUCTION = "production"


class Settings(BaseSettings):
    app_name: str = "AI Evolution API"
    app_version: str = "1.0.0"
    environment: Environment = Environment.DEVELOPMENT
    debug: bool = False
    log_level: str = "INFO"
    secret_key: str = "changeme"

    database_url: str = "postgresql+asyncpg://ai_user:ai_pass@localhost:5432/ai_evolution"
    database_pool_size: int = 20
    database_max_overflow: int = 10

    redis_url: str = "redis://localhost:6379/0"
    redis_cache_ttl: int = 300

    celery_broker_url: str = "redis://localhost:6379/1"
    celery_result_backend: str = "redis://localhost:6379/2"
    celery_worker_concurrency: int = 4

    crawl_user_agents: list[str] = [
        "Mozilla/5.0 (compatible; AIEvolutionBot/1.0)",
    ]
    crawl_request_timeout: int = 30
    crawl_max_retries: int = 3
    crawl_retry_delay: int = 60
    crawl_concurrent_limit: int = 10

    proxy_enabled: bool = False
    proxy_list: list[str] = []

    openai_api_key: str | None = None
    openai_model: str = "gpt-4o-mini"
    openai_embedding_model: str = "text-embedding-3-small"
    openai_max_tokens: int = 4096
    openai_temperature: float = 0.1
    analysis_batch_size: int = 20

    llm_base_url: str = "https://dashscope.aliyuncs.com/compatible-mode/v1"
    llm_api_key: str = ""
    llm_model: str = "qwen3.5-plus"
    llm_embedding_model: str = "text-embedding-v3"
    llm_embedding_dim: int = 1536

    tree_x_range: tuple[float, float] = (0.0, 100.0)
    tree_y_range: tuple[float, float] = (-20.0, 20.0)
    tree_z_range: tuple[float, float] = (0.0, 50.0)
    tree_force_iterations: int = 50
    tree_min_node_distance: float = 2.0

    api_prefix: str = "/api/v1"
    api_rate_limit: int = 100
    api_cors_origins: list[str] = ["http://localhost:3000"]

    ws_heartbeat_interval: int = 30

    # ── Supabase（PostgreSQL + pgvector + Auth）──
    supabase_url: str = ""
    supabase_anon_key: str = ""
    supabase_jwt_secret: str = ""
    supabase_service_role_key: str = ""

    # ── 周更 AI 总结（每周五 00:00）──
    weekly_digest_enabled: bool = True
    weekly_max_new_nodes: int = 10
    weekly_cron_day_of_week: str = "fri"
    weekly_cron_hour: int = 0
    weekly_cron_minute: int = 0
    tree_soft_cap: int = 0  # 0 = 不裁剪；>0 时超过则淘汰最低重要度节点

    # ── 监控面板访问令牌（生产环境用 ?key= 访问 /admin/monitor；为空则开发模式开放）──
    monitor_token: str = ""

    arxiv_categories: list[str] = ["cs.AI", "cs.LG", "cs.CL", "cs.RO", "cs.CV"]
    arxiv_max_results: int = 200

    rss_feeds: dict[str, list[str]] = {
        "official_blogs": [
            "https://openai.com/news/rss.xml",
            "https://deepmind.google/blog/rss.xml",
            "https://ai.meta.com/blog/feed/",
            "https://www.microsoft.com/en-us/research/blog/feed/",
            "https://blogs.nvidia.com/feed/",
            "https://huggingface.co/blog/feed.xml",
            "https://mistral.ai/news/feed/",
            "https://blog.google/technology/ai/rss/",
            "https://stability.ai/news/feed",
            "https://cohere.com/blog/feed",
        ],
        "authoritative": [
            "https://www.nist.gov/news-events/information%20technology/rss.xml",
            "https://www.nist.gov/blogs/cybersecurity-insights/rss.xml",
        ],
        "chinese_media": [
            "https://36kr.com/feed",
            "https://www.ithome.com/rss/",
        ],
        "tech_media": [
            "https://venturebeat.com/feed/",
            "https://thegradient.pub/rss/",
            "https://www.artificialintelligence-news.com/feed/",
            "https://syncedreview.com/feed/",
        ],
    }

    github_trending_languages: list[str] = ["python", "typescript", "rust"]
    github_search_topics: list[str] = [
        "artificial-intelligence",
        "large-language-models",
        "machine-learning",
    ]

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