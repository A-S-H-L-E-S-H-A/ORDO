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
    try:
        result = await continue_sync(sync_run_id=48, config=config)
        print("SUCCESS:", result)
    except Exception as e:
        traceback.print_exc()


asyncio.run(main())
