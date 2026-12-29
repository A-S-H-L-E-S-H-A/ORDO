#!/usr/bin/env python
"""Test script - documents that API integration requires GitHub token config."""
import sys
from pathlib import Path

_PROJECT_ROOT = Path(__file__).resolve().parents[2]
for _entry in (_PROJECT_ROOT, _PROJECT_ROOT / "packages"):
    if str(_entry) not in sys.path:
        sys.path.insert(0, str(_entry))

# Test all functional modules without API calls
from packages.data_ingestion.config import IngestionConfig

config = IngestionConfig(
    repository='PowerShell/PowerShell',
    api_base_url='https://api.github.com',
    timeout_seconds=15.0,
    max_pages=10,
    per_page=100,
    max_attempts=3,
    backoff_base_seconds=0.5,
    backoff_cap_seconds=8.0,
)
print('config: repository=' + config.repository + ', timeout=' + str(config.timeout_seconds) + 's')

from packages.data_ingestion.repository_parser import parse_issues_url, validate_repository_identity
owner, repo, sq = parse_issues_url('https://api.github.com/repos/PowerShell/PowerShell/issues?state=all&per_page=100')
validate_repository_identity(owner, repo)
print('repository_parser: owner=' + owner + ', repo=' + repo)

from packages.data_ingestion.validators import validate_issue_payload
test_payload = {
    'id': 123456, 'number': 42, 'title': 'Test issue',
    'state': 'open', 'user': {'login': 'testuser'},
    'created_at': '2026-01-02T03:04:05Z', 'updated_at': '2026-01-03T04:05:06Z',
    'closed_at': None, 'body': None,
    'labels': [{'name': 'bug'}, {'name': 'auth'}]
}
validate_issue_payload(test_payload)
print('validators: valid payload accepted')

from packages.data_ingestion.normalizer import normalize_issue, normalize_repository
norm = normalize_issue(test_payload, repository='PowerShell/PowerShell')
print('normalizer: github_issue_id=' + str(norm['github_issue_id']) + ', title=' + norm['title'])

from packages.data_ingestion.graphql_queries import ISSUE_NODE_LOOKUP_QUERY, ISSUE_PR_RELATIONSHIP_QUERY, REPOSITORY_METADATA_QUERY
print('graphql_queries: 3 queries loaded')

from packages.data_ingestion.exceptions import IngestionError, ConfigurationError
print('exceptions: typed error classes available')

print()
print('=' * 50)
print('ALL MODULE FUNCTIONAL TESTS PASSED (without API calls)')
print('=' * 50)
print()
print('NOTE: First-page API ingestion requires GitHub authentication.')
print('Set GITHUB_TOKEN env var or configure ORDO_GITHUB_REPOSITORY')
print('for live API integration tests.')
print()
print('Example env vars for live testing:')
print('  export ORDO_GITHUB_REPOSITORY=PowerShell/PowerShell')
print('  export GITHUB_TOKEN=ghp_your_personal_token')
print('  python -m packages.data_ingestion.pipeline run_first_page')
