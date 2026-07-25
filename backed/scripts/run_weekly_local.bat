@echo off
REM 一键运行周更全流程（爬虫 + AI 总结 + patch .aitree.json）
REM 在 backed/ 目录下双击或命令行执行
cd /d "%~dp0"

if exist ".venv\Scripts\python.exe" (
    ".venv\Scripts\python.exe" scripts\run_weekly_local.py %*
) else (
    python scripts\run_weekly_local.py %*
)

echo.
pause
