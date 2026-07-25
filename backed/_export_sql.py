import json
import sys
import asyncio
from datetime import date, datetime
from decimal import Decimal
from uuid import UUID

from sqlalchemy import text
from app.database import engine

OUTPUT = "data.sql"
TABLES = [
    "crawl_logs",
    "dynamic_categories",
    "events",
    "connections",
    "branch_creation_logs",
]

def escape(val):
    if val is None:
        return "NULL"
    if isinstance(val, bool):
        return "TRUE" if val else "FALSE"
    if isinstance(val, (int, float)):
        return str(val)
    if isinstance(val, Decimal):
        return str(val)
    if isinstance(val, UUID):
        return f"'{val}'::uuid"
    if isinstance(val, datetime):
        return f"'{val.isoformat()}'::timestamptz"
    if isinstance(val, date):
        return f"'{val.isoformat()}'::date"
    if isinstance(val, (dict, list)):
        return f"'{json.dumps(val, ensure_ascii=False).replace(chr(39), chr(39)+chr(39))}'::jsonb"
    if isinstance(val, str):
        escaped = val.replace("'", "''")
        return f"'{escaped}'"
    return f"'{str(val)}'"


async def export():
    async with engine.connect() as conn:
        with open(OUTPUT, "w", encoding="utf-8") as f:
            f.write("-- AI Evolution Database Export\n")
            f.write("-- Generated automatically\n\n")
            f.write("BEGIN;\n\n")

            for table in TABLES:
                result = await conn.execute(text(f"SELECT * FROM {table} ORDER BY id"))
                rows = result.fetchall()
                cols = list(result.keys())

                if not rows:
                    f.write(f"-- {table}: 0 rows (skipped)\n\n")
                    print(f"  {table}: 0 rows")
                    continue

                f.write(f"-- {table}: {len(rows)} rows\n")

                col_names = ", ".join(f'"{c}"' for c in cols)
                for row in rows:
                    vals = ", ".join(escape(row[i]) for i in range(len(cols)))
                    f.write(f"INSERT INTO {table} ({col_names}) VALUES ({vals}) ON CONFLICT DO NOTHING;\n")

                f.write("\n")
                print(f"  {table}: {len(rows)} rows")

            f.write("COMMIT;\n")

        print(f"\nDone! -> {OUTPUT}")

    await engine.dispose()

asyncio.run(export())