import asyncio
from app.database import async_session_factory
from sqlalchemy import text

async def c():
    async with async_session_factory() as s:
        r = await s.execute(text("SELECT COUNT(*) FROM events WHERE ai_summary IS NOT NULL AND ai_summary != ''"))
        print("Has summary:", r.scalar())
        r = await s.execute(text("SELECT COUNT(*) FROM events"))
        print("Total:", r.scalar())

asyncio.run(c())