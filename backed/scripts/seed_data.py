"""Seed data for AI Evolution database."""
import asyncio
from datetime import date
from app.database import async_session_factory
from app.models.event import Event
from app.models.connection import Connection
import structlog

logger = structlog.get_logger()

SEED_EVENTS = [
    {
        "title": "GPT-4 发布",
        "summary": "OpenAI released GPT-4, a multimodal large language model with significant improvements in reasoning, creativity, and safety.",
        "date": date(2023, 3, 14),
        "source": "openai",
        "source_id": "gpt-4-release",
        "url": "https://openai.com/research/gpt-4",
        "trunk": "text",
        "category": "gpt_series",
        "subcategory": "gpt-4",
        "open_source": "closed",
        "country": "us",
        "architecture": "Decoder-Only",
        "core_techs": ["多模态融合", "思维链推理", "安全对齐"],
        "importance": 9.5,
        "milestone_level": "S",
        "tags": ["GPT-4", "OpenAI", "Multimodal", "LLM"],
    },
    {
        "title": "Llama 3 开源发布",
        "summary": "Meta released Llama 3 8B and 70B models, setting new benchmarks for open-source LLMs.",
        "date": date(2024, 4, 18),
        "source": "meta",
        "source_id": "llama-3-release",
        "url": "https://ai.meta.com/blog/meta-llama-3/",
        "trunk": "text",
        "category": "llama_series",
        "subcategory": "llama-3",
        "open_source": "open",
        "country": "us",
        "architecture": "Decoder-Only",
        "core_techs": ["超长上下文", "量化部署"],
        "importance": 9.0,
        "milestone_level": "S",
        "tags": ["Llama 3", "Meta", "Open Source", "LLM"],
    },
    {
        "title": "Sora 发布——文本生成视频的重大突破",
        "summary": "OpenAI released Sora, a text-to-video generation model capable of creating realistic and imaginative scenes from text instructions.",
        "date": date(2024, 2, 15),
        "source": "openai",
        "source_id": "sora-release",
        "url": "https://openai.com/sora",
        "trunk": "video",
        "category": "sora",
        "subcategory": "sora-v1",
        "open_source": "closed",
        "country": "us",
        "architecture": "DiT",
        "core_techs": ["视频生成", "世界模型"],
        "importance": 9.5,
        "milestone_level": "S",
        "tags": ["Sora", "OpenAI", "Video", "Text-to-Video"],
    },
    {
        "title": "Stable Diffusion 3 发布",
        "summary": "Stability AI released Stable Diffusion 3, featuring improved image quality and typography capabilities with a new multimodal diffusion transformer architecture.",
        "date": date(2024, 6, 12),
        "source": "stability_ai",
        "source_id": "sd3-release",
        "url": "https://stability.ai/news/stable-diffusion-3",
        "trunk": "image",
        "category": "stable_diffusion",
        "subcategory": "sd3",
        "open_source": "open",
        "country": "europe",
        "architecture": "DiT",
        "core_techs": ["DALL-E图像生成"],
        "importance": 8.5,
        "milestone_level": "A",
        "tags": ["Stable Diffusion", "Stability AI", "Image", "Open Source"],
    },
    {
        "title": "DeepSeek-V3 发布",
        "summary": "DeepSeek released DeepSeek-V3, a 671B MoE model achieving GPT-4 level performance with significantly lower training cost.",
        "date": date(2024, 12, 26),
        "source": "deepseek",
        "source_id": "deepseek-v3-release",
        "url": "https://deepseek.com",
        "trunk": "text",
        "category": "deepseek_series",
        "subcategory": "deepseek-v3",
        "open_source": "open",
        "country": "china",
        "architecture": "MoE",
        "core_techs": ["MoE稀疏架构", "超长上下文"],
        "importance": 9.0,
        "milestone_level": "S",
        "tags": ["DeepSeek", "MoE", "China", "Open Source"],
    },
    {
        "title": "Midjourney V6 发布",
        "summary": "Midjourney released V6 with dramatically improved photorealism, better prompt adherence, and text rendering capabilities.",
        "date": date(2023, 12, 21),
        "source": "midjourney",
        "source_id": "midjourney-v6",
        "url": "https://midjourney.com",
        "trunk": "image",
        "category": "midjourney",
        "subcategory": "midjourney-v6",
        "open_source": "closed",
        "country": "us",
        "architecture": "Diffusion",
        "core_techs": ["DALL-E图像生成"],
        "importance": 8.0,
        "milestone_level": "A",
        "tags": ["Midjourney", "Image", "Diffusion"],
    },
    {
        "title": "Claude 3.5 Sonnet 发布",
        "summary": "Anthropic released Claude 3.5 Sonnet, setting new benchmarks in coding, reasoning, and vision tasks.",
        "date": date(2024, 6, 20),
        "source": "anthropic",
        "source_id": "claude-3.5-sonnet",
        "url": "https://anthropic.com",
        "trunk": "text",
        "category": "claude_series",
        "subcategory": "claude-3.5-sonnet",
        "open_source": "closed",
        "country": "us",
        "architecture": "Decoder-Only",
        "core_techs": ["代码生成", "思维链推理", "安全对齐"],
        "importance": 9.0,
        "milestone_level": "S",
        "tags": ["Claude", "Anthropic", "LLM", "Safety"],
    },
    {
        "title": "GitHub Copilot Chat 全面开放",
        "summary": "GitHub Copilot Chat became generally available, bringing AI-powered coding assistance to all developers.",
        "date": date(2023, 12, 29),
        "source": "github",
        "source_id": "copilot-chat-ga",
        "url": "https://github.blog",
        "trunk": "other",
        "category": "copilot",
        "subcategory": "copilot-chat",
        "open_source": "closed",
        "country": "us",
        "architecture": "Decoder-Only",
        "core_techs": ["代码生成"],
        "importance": 8.0,
        "milestone_level": "A",
        "tags": ["Copilot", "GitHub", "Code", "Developer Tools"],
    },
]


async def seed():
    async with async_session_factory() as session:
        for event_data in SEED_EVENTS:
            event = Event(**event_data)
            session.add(event)

        await session.commit()
        logger.info("Seed data inserted", count=len(SEED_EVENTS))


if __name__ == "__main__":
    asyncio.run(seed())