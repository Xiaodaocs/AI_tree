import asyncio
from app.database import async_session_factory
from sqlalchemy import text


async def main():
    async with async_session_factory() as db:
        r = await db.execute(text(
            "SELECT column_name, data_type FROM information_schema.columns "
            "WHERE table_name='dynamic_categories' ORDER BY ordinal_position"
        ))
        for c in r:
            print(f"{c[0]:20s} {c[1]}")

asyncio.run(main())