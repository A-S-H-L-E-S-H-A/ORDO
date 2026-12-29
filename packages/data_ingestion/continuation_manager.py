import asyncio
import sys
import traceback
import os
from pathlib import Path

_PROJECT_ROOT = Path(__file__).resolve().parents[2]
for _entry in (_PROJECT_ROOT, _PROJECT_ROOT / "packages"):
    if str(_entry) not in sys.path:
        sys.path.insert(0, str(_entry))

# Load environment variables from .env file in project root
env_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), '.env')
if os.path.exists(env_path):
    with open(env_path, 'r') as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith('#') and '=' in line:
                key, _, value = line.partition('=')
                key = key.strip()
                value = value.strip().strip('"').strip("'")
                os.environ.setdefault(key, value)

from packages.data_ingestion.config import IngestionConfig
from packages.data_ingestion.pipeline import continue_sync


async def main():
    config = IngestionConfig.from_env()
    sync_run_id = 48
    page = 0
    
    while True:
        page += 1
        try:
            result = await continue_sync(sync_run_id=sync_run_id, config=config)
            print(
                f"Page {result['page']}: "
                f"issues={result['issues_received']}, "
                f"inserted={result['issues_inserted']}, "
                f"next_url={'YES' if result['next_page_url'] else 'NO'}"
            )
            if not result["next_page_url"]:
                print(f"\nAll pages fetched! Total pages processed: {result['page']}")
                break
        except Exception as e:
            print(f"\nERROR on page {page}: {e}")
            traceback.print_exc()
            break


asyncio.run(main())
