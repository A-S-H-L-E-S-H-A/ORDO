import asyncio
import sys
from pathlib import Path

_PROJECT_ROOT = Path(__file__).resolve().parents[2]
for _entry in (_PROJECT_ROOT, _PROJECT_ROOT / "packages"):
    if str(_entry) not in sys.path:
        sys.path.insert(0, str(_entry))

import os
from packages.data_ingestion.config import IngestionConfig
from packages.data_ingestion.client import GitHubClient


def debug_headers():
    config = IngestionConfig.from_env()
    client = GitHubClient(config)
    
    url = f"{config.api_base_url}/repos/{config.repository}/issues"
    params = {"state": "all", "per_page": 100, "page": 1}
    
    print(f"Fetching: {url}")
    print(f"Params: {params}")
    
    payload, headers = client.get_json(url, params=params)
    
    print(f"\nPayload type: {type(payload)}")
    print(f"Payload length: {len(payload) if isinstance(payload, list) else 'N/A'}")
    
    print(f"\nResponse headers:")
    for key, value in headers.items():
        print(f"  {key}: {value}")
    
    # Check for Link header specifically
    link = headers.get("Link")
    print(f"\nLink header: {link}")
    
    # Check rate limit
    print(f"\nRateLimit-Remaining: {headers.get('X-RateLimit-Remaining')}")
    print(f"RateLimit-Limit: {headers.get('X-RateLimit-Limit')}")


debug_headers()
