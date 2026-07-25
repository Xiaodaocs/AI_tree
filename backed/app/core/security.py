from fastapi import Request
from fastapi.responses import JSONResponse
from app.core.exceptions import AppException
import structlog

logger = structlog.get_logger()


async def app_exception_handler(request: Request, exc: AppException):
    logger.error("App exception", path=request.url.path, message=exc.message)
    return JSONResponse(
        status_code=exc.code,
        content={
            "success": False,
            "error": exc.message,
            "details": exc.details,
        },
    )


async def generic_exception_handler(request: Request, exc: Exception):
    logger.error("Unhandled exception", path=request.url.path, error=str(exc))
    return JSONResponse(
        status_code=500,
        content={
            "success": False,
            "error": "Internal server error",
        },
    )