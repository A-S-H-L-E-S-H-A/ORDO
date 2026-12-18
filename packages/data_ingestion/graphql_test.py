import os
import sys
from pathlib import Path

_PROJECT_ROOT = Path(__file__).resolve().parents[2]
for _entry in (_PROJECT_ROOT, _PROJECT_ROOT / "packages"):
    if str(_entry) not in sys.path:
        sys.path.insert(0, str(_entry))

# GITHUB_TOKEN and DATABASE_URL set via GitHub Actions CI workflow or environment variables

# os.environ['ORDO_GITHUB_REPOSITORY'] = 'PowerShell/PowerShell'
# os.environ['DATABASE_URL'] = 'postgresql://neondb_owner:npg_pEfWoaPT85xd@ep-frosty-bird-aop8gcds-pooler.c-2.ap-southeast-1.aws.neon.tech/ORDO?sslmode=require&channel_binding=require'

from packages.data_ingestion.config import IngestionConfig
from packages.data_ingestion.graphql_client import GraphQLClient

config = IngestionConfig.from_env()
client = GraphQLClient(config)

query = 'query { repository(owner: "PowerShell", name: "PowerShell") { id name } }'
try:
    result = client.execute(query, variables={})
    print('GraphQL auth OK:', result)
except Exception as e:
    print('GraphQL auth FAILED:', e)
    import traceback
    traceback.print_exc()
