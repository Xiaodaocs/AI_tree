@echo off
chcp 65001 >nul
title AI Evolution - 后端服务

echo.
echo ╔══════════════════════════════════════════╗
echo ║     AI Evolution 后端 - 启动         ║
echo ╚══════════════════════════════════════════╝
echo.

:: 1. 检查 PostgreSQL
echo [1/2] 检查 PostgreSQL...
sc query postgresql-x64-18 | find "RUNNING" >nul
if %errorlevel% neq 0 (
    echo   ⚠ PostgreSQL 未运行，尝试启动...
    net start postgresql-x64-18 >nul 2>&1
    if %errorlevel% neq 0 (
        echo   ❌ PostgreSQL 启动失败，请手动启动
        pause
        exit /b 1
    )
    echo   ✅ PostgreSQL 已启动
) else (
    echo   ✅ PostgreSQL 运行中
)

:: 2. 启动后端
echo [2/2] 启动 FastAPI 后端...
echo   📡 API 文档: http://localhost:8000/docs
echo   🌲 树数据:   http://localhost:8000/api/v1/tree
echo   ❤  健康检查: http://localhost:8000/api/v1/health
echo.
echo   按 Ctrl+C 停止服务
echo ──────────────────────────────────────────
echo.

cd /d "%~dp0"
.venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000

pause