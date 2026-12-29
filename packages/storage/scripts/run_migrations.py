import os
import sys
from pathlib import Path

# Set environment variables before importing anything
os.environ.setdefault("DATABASE_URL", "postgresql+asyncpg://postgres:postgres@localhost:5432/ordo")
os.environ.setdefault("DATABASE_URL_UNPOOLED", "postgresql+psycopg2://postgres:postgres@localhost:5432/ordo")

REPO_ROOT = Path(__file__).resolve().parents[3]
STORAGE_DIR = REPO_ROOT / "packages" / "storage"
STORAGE_SRC = STORAGE_DIR / "src"

for _path in (str(REPO_ROOT), str(STORAGE_SRC)):
    if _path not in sys.path:
        sys.path.insert(0, _path)

from alembic.config import Config
from alembic import command

config = Config(str(STORAGE_DIR / "alembic.ini"))
config.set_main_option("sqlalchemy.url", os.environ["DATABASE_URL_UNPOOLED"])

print("Running Alembic migrations...")
command.upgrade(config, "head")
print("Migrations complete.")

# Verify the schema exists
import sqlalchemy

engine = sqlalchemy.create_engine(os.environ["DATABASE_URL_UNPOOLED"])
with engine.connect() as conn:
    result = conn.execute(
        sqlalchemy.text(
            "SELECT schema_name FROM information_schema.schemata WHERE schema_name = 'github'"
        )
    ).scalar()
    print(f"Schema 'github' exists: {result is not None}")

    # Check for sync_runs table
    result = conn.execute(
        sqlalchemy.text(
            """SELECT table_name FROM information_schema.tables WHERE table_schema = 'github' AND table_name = 'sync_runs'"""
        )
    ).scalar()
    print(f"Table 'github.sync_runs' exists: {result is not None}")
