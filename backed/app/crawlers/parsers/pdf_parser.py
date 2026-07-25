import structlog

logger = structlog.get_logger()


class PDFParser:
    def parse(self, content: bytes) -> dict:
        return {"title": "", "text": "", "pages": 0}


class MarkdownParser:
    def parse(self, content: str) -> dict:
        return {"title": "", "text": content, "length": len(content)}