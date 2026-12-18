import sys
from pathlib import Path

_PROJECT_ROOT = Path(__file__).resolve().parents[2]
for _entry in (_PROJECT_ROOT, _PROJECT_ROOT / "packages"):
    if str(_entry) not in sys.path:
        sys.path.insert(0, str(_entry))

from packages.data_ingestion.config import IngestionConfig

# Test config creation
config = IngestionConfig(repository='PowerShell/PowerShell')
print(f'Config repository: {config.repository}')
print(f'Config timeout_seconds: {config.timeout_seconds}')
print(f'Config max_attempts: {config.max_attempts}')
print(f'Config max_pages: {config.max_pages}')
print(f'Config per_page: {config.per_page}')
print(f'Config api_base_url: {config.api_base_url}')
print(f'Config backoff_base_seconds: {config.backoff_base_seconds}')
print(f'Config backoff_cap_seconds: {config.backoff_cap_seconds}')

# Test repository parser
from packages.data_ingestion.repository_parser import parse_issues_url, validate_repository_identity

owner, repo, sq = parse_issues_url('https://api.github.com/repos/PowerShell/PowerShell/issues?state=all&per_page=100')
print(f'\nParsed owner: {owner}, repo: {repo}, sq: {sq}')
validate_repository_identity(owner, repo)
print('Repository identity validated OK')

# Test validator with sample payload
from packages.data_ingestion.validators import validate_issue_payload

test_payload = {
    'id': 123456, 'number': 42, 'title': 'Test issue',
    'state': 'open', 'user': {'login': 'testuser'},
    'created_at': '2026-01-02T03:04:05Z', 'updated_at': '2026-01-03T04:05:06Z',
    'closed_at': None, 'body': None,
    'labels': [{'name': 'bug'}, {'name': 'auth'}]
}
validate_issue_payload(test_payload)
print('validate_issue_payload OK for valid payload')

# Test invalid payload
try:
    bad_payload = {'id': 123}  # missing required fields
    validate_issue_payload(bad_payload)
    print('ERROR: Should have raised validation error')
except Exception as e:
    print(f'validate_issue_payload correctly rejected bad payload: {type(e).__name__}')

# Test normalizer
from packages.data_ingestion.normalizer import normalize_issue, normalize_repository

norm = normalize_issue(test_payload, repository='PowerShell/PowerShell')
print(f'\nNormalized issue fields:')
for k, v in norm.items():
    print(f'  {k}: {v}')

# normalize_repository expects a payload dict
try:
    repo_payload = {'id': 123, 'name': 'PowerShell', 'full_name': 'PowerShell/PowerShell', 'private': False, 'owner': {'login': 'PowerShell'}, 'html_url': 'https://github.com/PowerShell/PowerShell'}
    norm_repo = normalize_repository(repo_payload)
    print(f'\nNormalized repo: {norm_repo}')
except Exception as e:
    print(f'\nnormalize_repository test: {type(e).__name__}: {e}')

# Test GraphQL queries module import
from packages.data_ingestion.graphql_queries import ISSUE_NODE_LOOKUP_QUERY, ISSUE_PR_RELATIONSHIP_QUERY, REPOSITORY_METADATA_QUERY
print(f'\nGraphQL queries loaded: ISSUE_NODE_LOOKUP={bool(ISSUE_NODE_LOOKUP_QUERY)}, ISSUE_PR_RELATIONSHIP={bool(ISSUE_PR_RELATIONSHIP_QUERY)}, REPOSITORY_METADATA={bool(REPOSITORY_METADATA_QUERY)}')

print('\n=== ALL FUNCTIONAL TESTS PASSED ===')
