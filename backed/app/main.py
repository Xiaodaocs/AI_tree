from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.api.router import api_router
from app.api.websocket.tree_ws import router as ws_router
from app.core.scheduler import shutdown_scheduler, start_scheduler
import structlog

logger = structlog.get_logger()


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting AI Evolution API", version=settings.app_version)
    start_scheduler()  # APScheduler：每周五 00:00 跑周更 AI 总结（进程内，替代 Celery）
    yield
    shutdown_scheduler()
    logger.info("Shutting down AI Evolution API")


app = FastAPI(
    title="AI 进化树 API",
    description="AI 技术演进追踪系统，提供 3D 树状可视化数据接口",
    version=settings.app_version,
    lifespan=lifespan,
    docs_url="/docs" if settings.debug else None,
    redoc_url="/redoc" if settings.debug else None,
    swagger_ui_parameters={
        "defaultModelsExpandDepth": -1,
        "displayRequestDuration": True,
        "docExpansion": "list",
        "filter": True,
        "showExtensions": True,
    },
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.api_cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix=settings.api_prefix)
app.include_router(ws_router)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)