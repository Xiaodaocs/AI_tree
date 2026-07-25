import re


def truncate(text: str, max_length: int = 500, suffix: str = "...") -> str:
    if len(text) <= max_length:
        return text
    return text[:max_length - len(suffix)] + suffix


def strip_html(html: str) -> str:
    clean = re.compile("<.*?>")
    return re.sub(clean, "", html)


def normalize_text(text: str) -> str:
    text = " ".join(text.split())
    return text.strip()