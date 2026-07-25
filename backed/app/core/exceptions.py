class AppException(Exception):
    def __init__(self, message: str, code: int = 400, details: dict | None = None):
        self.message = message
        self.code = code
        self.details = details or {}
        super().__init__(self.message)


class NotFoundException(AppException):
    def __init__(self, resource: str, identifier: str):
        super().__init__(
            message=f"{resource} not found: {identifier}",
            code=404,
        )


class CrawlException(AppException):
    def __init__(self, source: str, message: str):
        super().__init__(
            message=f"Crawl error [{source}]: {message}",
            code=500,
            details={"source": source},
        )


class AnalysisException(AppException):
    def __init__(self, message: str):
        super().__init__(message=f"Analysis error: {message}", code=500)


class ConfigurationException(AppException):
    def __init__(self, message: str):
        super().__init__(message=f"Configuration error: {message}", code=500)


class RateLimitException(AppException):
    def __init__(self):
        super().__init__(message="Rate limit exceeded", code=429)