import asyncio
import sys

import asyncpg


async def main() -> int:
    try:
        conn = await asyncpg.connect(
            user="postgres",
            password="postgres",
            host="localhost",
            port=5432,
            database="postgres",
        )
    except Exception as exc:  # noqa: BLE001
        print("CONNECT_FAILED", type(exc).__name__, exc)
        return 1

    try:
        rows = await conn.fetch("SELECT datname FROM pg_database WHERE datname = 'skytrack_nepal'")
        print("CONNECT_OK")
        print("DB_EXISTS", bool(rows))
        if not rows:
            await conn.execute("CREATE DATABASE skytrack_nepal")
            print("DB_CREATED")
    finally:
        await conn.close()
    return 0


sys.exit(asyncio.run(main()))
