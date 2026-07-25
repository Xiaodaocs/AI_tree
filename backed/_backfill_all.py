import asyncio
from app.database import async_session_factory
from app.analysis.pipeline import Summarizer
from sqlalchemy import text

CONCURRENCY = 10

semaphore = asyncio.Semaphore(CONCURRENCY)
summarizer = Summarizer()
done_count = 0
fail_count = 0
total = 0
lock = asyncio.Lock()

async def process_one(row):
    global done_count, fail_count
    async with semaphore:
        event = {
            "id": row[0],
            "title": row[1],
            "full_content": row[2],
            "milestone_level": row[3],
        }
        try:
            result = await summarizer.summarize(event)
            summary = result.get("ai_summary", "")
            if summary:
                async with async_session_factory() as s:
                    await s.execute(
                        text("UPDATE events SET ai_summary = :s WHERE id = :id"),
                        {"s": summary, "id": row[0]}
                    )
                    await s.commit()
                async with lock:
                    done_count += 1
                    print(f"[{done_count}/{total}] {event['title'][:40]}...")
            else:
                async with lock:
                    fail_count += 1
        except Exception as e:
            async with lock:
                fail_count += 1

async def backfill():
    global total
    async with async_session_factory() as s:
        r = await s.execute(
            text("SELECT id, title, full_content, milestone_level FROM events WHERE ai_summary IS NULL OR ai_summary = '' ORDER BY milestone_level")
        )
        rows = r.fetchall()
    
    total = len(rows)
    print(f"Need: {total}, concurrent: {CONCURRENCY}")
    
    await asyncio.gather(*[process_one(row) for row in rows])
    
    print(f"\nDone! success: {done_count}, fail: {fail_count}")

asyncio.run(backfill())