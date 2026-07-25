import asyncio
from app.database import async_session_factory
from app.models.event import Event
from app.analysis.pipeline import Classifier
from sqlalchemy import func, select


async def main():
    classifier = Classifier()

    async with async_session_factory() as db:
        result = await db.execute(select(Event))
        events = result.scalars().all()

        print(f"Total: {len(events)}")
        updated = 0
        for event in events:
            old_cat = event.category
            old_trunk = event.trunk

            event_dict = {
                "title": event.title,
                "summary": event.summary or "",
                "trunk": event.trunk or "text",
                "category": event.category,
            }
            classified = await classifier.classify(event_dict)

            new_trunk = classified.get("trunk", "text")
            new_cat = classified.get("category")

            if old_cat != new_cat or old_trunk != new_trunk:
                event.trunk = new_trunk
                event.category = new_cat
                updated += 1
                print(f"  [{old_trunk}/{old_cat}] -> [{new_trunk}/{new_cat}] {event.title[:60]}")

        if updated > 0:
            await db.commit()
            print(f"\nUpdated: {updated} events")
        else:
            print("\nNo updates needed")

        result = await db.execute(
            select(Event.trunk, Event.category, func.count(Event.id))
            .group_by(Event.trunk, Event.category)
        )
        print("\nAfter re-classification:")
        for trunk, cat, cnt in result:
            print(f"  {trunk} / {cat}: {cnt}")


asyncio.run(main())