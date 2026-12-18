"""Pytest configuration for the ORDO repository.

Ensures the repository root (for ``packages.*`` imports) and the storage
``src`` directory (for top-level ``ordo_storage`` imports) are on
``sys.path``, and provides safe defaults for required environment
variables so test collection works without a live database or GitHub
token.
"""

from __future__ import annotations

import os
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent
STORAGE_SRC = PROJECT_ROOT / "packages" / "storage" / "src"

for _path in (str(PROJECT_ROOT), str(STORAGE_SRC)):
    if _path not in sys.path:
        sys.path.insert(0, _path)

# Defaults for required configuration. Workflow-provided values win.
os.environ.setdefault(
    "DATABASE_URL",
    "postgresql+psycopg2://postgres:postgres@localhost:5432/ordo",
)
os.environ.setdefault(
    "DATABASE_URL_UNPOOLED",
    "postgresql+psycopg2://postgres:postgres@localhost:5432/ordo",
)
os.environ.setdefault("ORDO_GITHUB_REPOSITORY", "PowerShell/PowerShell")
os.environ.setdefault("GITHUB_TOKEN", "")
