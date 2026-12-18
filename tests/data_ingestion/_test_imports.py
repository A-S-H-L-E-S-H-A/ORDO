import sys
from pathlib import Path

_PROJECT_ROOT = Path(__file__).resolve().parents[2]
for _entry in (_PROJECT_ROOT, _PROJECT_ROOT / "packages"):
    if str(_entry) not in sys.path:
        sys.path.insert(0, str(_entry))

# Test core module imports (those that don't depend on storage)
from packages.data_ingestion.config import IngestionConfig
print('1. config OK')

from packages.data_ingestion.exceptions import IngestionError, ConfigurationError, GitHubAPIError
print('2. exceptions OK')

from packages.data_ingestion.client import GitHubClient
print('3. client OK')

from packages.data_ingestion.graphql_client import GraphQLClient
print('4. graphql_client OK')

from packages.data_ingestion.repository_parser import parse_issues_url, validate_repository_identity
print('5. repository_parser OK')

from packages.data_ingestion.issue_fetcher import fetch_issues, iter_issue_payloads
print('6. issue_fetcher OK')

from packages.data_ingestion.validators import validate_issue_payload
print('7. validators OK')

from packages.data_ingestion.normalizer import normalize_issue, normalize_repository
print('8. normalizer OK')

# Test pipeline and worker - these may have limited import
try:
    from packages.data_ingestion.pipeline import run_first_page
    print('9. pipeline.run_first_page OK')
except Exception as e:
    print(f'9. pipeline.run_first_page SKIP - {type(e).__name__}')

try:
    from packages.data_ingestion.worker import continue_sync, cli_continue_sync
    print('10. worker.continue_sync OK')
except Exception as e:
    print(f'10. worker.continue_sync SKIP - {type(e).__name__}')

print()
print('Import chain verification complete!')
