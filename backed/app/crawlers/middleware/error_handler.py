import structlog

logger = structlog.get_logger()


class ErrorHandler:
    def __init__(self):
        self.error_counts: dict[str, int] = {}
        self.circuit_open: set[str] = set()

    def handle(self, source: str, error: Exception) -> None:
        self.error_counts[source] = self.error_counts.get(source, 0) + 1
        logger.error("Crawl error", source=source, error=str(error))

        if self.error_counts[source] >= 5:
            self.circuit_open.add(source)
            logger.warning("Circuit breaker open", source=source)

    def is_open(self, source: str) -> bool:
        return source in self.circuit_open

    def reset(self, source: str) -> None:
        self.error_counts.pop(source, None)
        self.circuit_open.discard(source)


error_handler = ErrorHandler()