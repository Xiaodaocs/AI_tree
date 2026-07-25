from bs4 import BeautifulSoup

import structlog

logger = structlog.get_logger()


class HTMLParser:
    def parse(self, html: str) -> dict:
        soup = BeautifulSoup(html, "html.parser")

        for tag in soup(["script", "style", "nav", "footer", "header"]):
            tag.decompose()

        title = ""
        title_tag = soup.find("title")
        if title_tag:
            title = title_tag.get_text(strip=True)

        text = soup.get_text(separator="\n", strip=True)
        lines = [line.strip() for line in text.split("\n") if line.strip()]

        return {
            "title": title,
            "text": "\n".join(lines),
            "length": len("\n".join(lines)),
        }