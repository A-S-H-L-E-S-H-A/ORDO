#!/usr/bin/env python
"""Run GitHub issue ingestion pipeline and export results as JSON files."""

import asyncio
import json
import os
import sys
from pathlib import Path

_PROJECT_ROOT = Path(__file__).resolve().parents[2]
for _entry in (_PROJECT_ROOT, _PROJECT_ROOT / "packages"):
    if str(_entry) not in sys.path:
        sys.path.insert(0, str(_entry))

from packages.data_ingestion.pipeline import run_first_page


async def main():
    print("=" * 60)
    print("ORDO GitHub Issue Ingestion Pipeline")
    print("=" * 60)

    # Check environment variables
    token = os.environ.get("GITHUB_TOKEN", "")
    repo = os.environ.get("ORDO_GITHUB_REPOSITORY", "")
    print(f"Repository: {repo}")
    print(f"GitHub Token: {'SET' if token else 'NOT SET'}")

    if not token or not repo:
        print("\nERROR: Missing GITHUB_TOKEN or ORDO_GITHUB_REPOSITORY env vars!")
        print("Set them before running:")
        print('  set GITHUB_TOKEN=your_token')
        print('  set ORDO_GITHUB_REPOSITORY=PowerShell/PowerShell')
        return

    # Create export directory
    export_dir = os.path.join(
        'C:/Users/SangeethaDola/Project/ORDO/packages/data_ingestion',
        'json_exports'
    )
    os.makedirs(export_dir, exist_ok=True)
    print(f"\nExport directory: {export_dir}")

    print("\nStarting ingestion pipeline...")
    print("-" * 60)

    try:
        result = await run_first_page(
            repository_input='https://api.github.com/repos/PowerShell/PowerShell/issues'
        )

        print("\n" + "=" * 60)
        print("INGESTION RESULTS")
        print("=" * 60)
        for k, v in result.items():
            print(f"  {k}: {v}")

        # Save sync_run.json
        sync_run_data = {
            "sync_run_id": result.get("sync_run_id"),
            "repository": result.get("repository"),
            "page": result.get("page"),
            "issues_received": result.get("issues_received"),
            "issues_validated": result.get("issues_validated"),
            "issues_inserted": result.get("issues_inserted"),
            "prs_excluded": result.get("prs_excluded"),
            "invalid_rejected": result.get("invalid_rejected"),
            "next_page_url": result.get("next_page_url"),
            "sync_status": result.get("sync_status"),
        }
        with open(os.path.join(export_dir, "sync_run.json"), "w", encoding="utf-8") as f:
            json.dump(sync_run_data, f, indent=2)

        # Save issues_page_1.json
        issues_data = {
            "repository": result.get("repository"),
            "page": result.get("page"),
            "issues_received": result.get("issues_received"),
            "prs_excluded": result.get("prs_excluded"),
            "issues": result.get("issues", []),
        }
        with open(os.path.join(export_dir, "issues_page_1.json"), "w", encoding="utf-8") as f:
            json.dump(issues_data, f, indent=2)

        # Save users_page_1.json
        users_data = {
            "repository": result.get("repository"),
            "page": result.get("page"),
            "users": result.get("users", []),
        }
        with open(os.path.join(export_dir, "users_page_1.json"), "w", encoding="utf-8") as f:
            json.dump(users_data, f, indent=2)

        # Save labels_page_1.json
        labels_data = {
            "repository": result.get("repository"),
            "page": result.get("page"),
            "labels": result.get("labels", []),
        }
        with open(os.path.join(export_dir, "labels_page_1.json"), "w", encoding="utf-8") as f:
            json.dump(labels_data, f, indent=2)

        print("\n" + "=" * 60)
        print("JSON FILES SAVED")
        print("=" * 60)
        print(f"  Directory: {export_dir}")
        print(f"  - sync_run.json")
        print(f"  - issues_page_1.json")
        print(f"  - users_page_1.json")
        print(f"  - labels_page_1.json")
        print("=" * 60)

    except Exception as e:
        print(f"\nERROR: {e}")
        import traceback
        traceback.print_exc()


if __name__ == "__main__":
    asyncio.run(main())
