import asyncio
import json
import sys
sys.path.insert(0, 'packages')
sys.path.insert(0, '.')

from packages.storage.src.ordo_storage.db.session import async_session_factory
from packages.storage.src.ordo_storage.models.github import SyncRun


async def check_sync_run():
    async with async_session_factory() as session:
        run = await session.get(SyncRun, 48)
        if run is None:
            print("Sync run 48 not found")
            return
        print(f"id: {run.id}")
        print(f"status: {run.status!r}")
        print(f"summary: {run.summary!r}")
        print(f"summary type: {type(run.summary)}")
        if run.summary:
            try:
                d = json.loads(run.summary)
                print(f"parsed summary: {d}")
                print(f"next_page_url: {d.get('next_page_url')!r}")
            except Exception as e:
                print(f"JSON parse error: {e}")


asyncio.run(check_sync_run())
