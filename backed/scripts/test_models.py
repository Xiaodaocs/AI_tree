import asyncio
import os

from openai import AsyncOpenAI

from app.config import settings

API_KEY = settings.llm_api_key or os.environ.get("LLM_API_KEY", "")
BASE_URL = settings.llm_base_url

MODELS = [
    "doubao-1.5-pro-32k",
    "doubao-pro-32k",
    "doubao-pro-128k",
    "doubao-lite-32k",
    "deepseek-r1",
    "deepseek-v3",
    "deepseek-r1-0528",
    "k3",
    "kimi-moonshot-v1",
    "qwen-plus",
    "qwen-max",
    "ep-20250101000000-xxxxx",
]


async def test_model(client: AsyncOpenAI, model: str) -> str:
    try:
        r = await client.chat.completions.create(
            model=model,
            messages=[{"role": "user", "content": "hi"}],
            max_tokens=10,
        )
        return f"✅ {r.choices[0].message.content}"
    except Exception as e:
        msg = str(e)
        if "UnsupportedModel" in msg:
            return "❌ 不支持 Agent Plan"
        elif "AuthenticationError" in msg or "401" in msg:
            return "❌ 认证失败"
        elif "RateLimit" in msg:
            return "⏳ 限流"
        else:
            return f"❌ {msg[:80]}"


async def main():
    if not API_KEY:
        print("❌ 未配置 LLM_API_KEY（请在 backed/.env 或环境变量中设置）")
        return
    client = AsyncOpenAI(api_key=API_KEY, base_url=BASE_URL)
    for model in MODELS:
        result = await test_model(client, model)
        print(f"  {model:<30s} {result}")


if __name__ == "__main__":
    asyncio.run(main())