import asyncio
from packages.storage.src.ordo_storage.db.session import async_session_factory
from sqlalchemy import text
import json

async def check():
    async with async_session_factory() as session:
        result = await session.execute(text('SELECT COUNT(*) FROM github.issues'))
        print(f'Total issue rows: {result.scalar()}')
        
        result = await session.execute(text('SELECT COUNT(DISTINCT github_issue_id) FROM github.issues'))
        print(f'Unique github_issue_id count: {result.scalar()}')
        
        result = await session.execute(text("SELECT summary FROM github.sync_runs WHERE id = 56"))
        row = result.fetchone()
        if row:
            summary = json.loads(row[0])
            print(f'Sync run 56 summary: pages_fetched={summary.get("pages_fetched")}, issues_inserted={summary.get("issues_inserted")}')

asyncio.run(check())
