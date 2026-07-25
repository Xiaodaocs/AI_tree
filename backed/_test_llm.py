import asyncio
from app.analysis.pipeline import Summarizer


async def test():
    s = Summarizer()
    print(f"enabled={s._enabled}, model={s._model}")

    event = {
        "title": "GPT-4o发布：多模态AI新纪元",
        "summary": "OpenAI发布了GPT-4o模型，支持文本、图像、音频多模态输入输出，响应速度提升2倍，价格降低50%",
        "source": "openai_blog",
        "trunk": "text",
        "category": "gpt_series",
        "open_source": "closed",
        "country": "us",
        "architecture": "Decoder-Only",
        "core_techs": ["多模态融合", "思维链推理"],
        "milestone_level": "S",
        "tags": ["ai", "multimodal"],
    }

    result = await s.summarize(event)
    print(f"ai_summary: {result.get('ai_summary')}")
    print(f"ai_insight: {result.get('ai_insight')}")


asyncio.run(test())