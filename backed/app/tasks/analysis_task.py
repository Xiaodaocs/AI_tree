from typing import Any

from app.analysis.pipeline import AnalysisPipeline

import structlog

logger = structlog.get_logger()


async def run_analysis(events: list[dict[str, Any]]) -> list[dict[str, Any]]:
    logger.info("Starting analysis pipeline", event_count=len(events))
    pipeline = AnalysisPipeline()
    results = await pipeline.run(events)
    logger.info("Analysis pipeline complete", result_count=len(results))
    return results