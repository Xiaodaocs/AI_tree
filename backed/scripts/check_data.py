import asyncio
from app.database import async_session_factory
from app.models.event import Event
from app.models.dynamic_category import DynamicCategory
from sqlalchemy import func, select


async def main():
    async with async_session_factory() as db:
        total = await db.scalar(select(func.count(Event.id)))
        print(f"Total events: {total}")

        result = await db.execute(
            select(Event.trunk, Event.category, func.count(Event.id))
            .group_by(Event.trunk, Event.category)
            .order_by(func.count(Event.id).desc())
        )
        print("\nEvents by trunk/category:")
        for trunk, cat, cnt in result:
            print(f"  {trunk}/{cat}: {cnt}")

        dc_count = await db.scalar(select(func.count(DynamicCategory.id)))
        print(f"\nDynamic categories: {dc_count}")

        result = await db.execute(select(DynamicCategory))
        for dc in result.scalars():
            print(f"  [{dc.trunk}] {dc.name} (samples={dc.sample_count})")


asyncio.run(main())