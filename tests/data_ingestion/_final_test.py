import os
import sys
from pathlib import Path

# Get the ORDO project root dynamically
PROJECT_ROOT = Path(__file__).resolve().parents[2]

# Add project root to Python import path
sys.path.insert(0, str(PROJECT_ROOT))

# Configure ingestion environment
os.environ["ORDO_GITHUB_REPOSITORY"] = "PowerShell/PowerShell"

# Do not hardcode a GitHub token
from packages.data_ingestion.config import IngestionConfig
config = IngestionConfig.from_env()
print('1. Config.from_env(): OK')
print('   repository=' + config.repository + ', token set=' + str(config.token is not None))

from packages.data_ingestion import config as cfg_mod, exceptions, client, graphql_client
from packages.data_ingestion.repository_parser import parse_issues_url, validate_repository_identity
from packages.data_ingestion.issue_fetcher import fetch_issues, iter_issue_payloads
from packages.data_ingestion.validators import validate_issue_payload
from packages.data_ingestion.normalizer import normalize_issue, normalize_repository
from packages.data_ingestion.graphql_queries import ISSUE_NODE_LOOKUP_QUERY, ISSUE_PR_RELATIONSHIP_QUERY, REPOSITORY_METADATA_QUERY
print('2. All module imports: OK')

owner, repo, sq = parse_issues_url('https://api.github.com/repos/PowerShell/PowerShell/issues?state=all&per_page=100')
validate_repository_identity(owner, repo)
print('3. repository_parser: OK (owner=' + owner + ', repo=' + repo + ')')

test_payload = {'id': 123456, 'number': 42, 'title': 'Test', 'state': 'open', 'user': {'login': 'test'}, 'created_at': '2026-01-02T03:04:05Z', 'updated_at': '2026-01-03T04:05:06Z', 'closed_at': None, 'body': None, 'labels': [{'name': 'bug'}]}
validate_issue_payload(test_payload)
print('4. validators.validate_issue_payload: OK')

norm = normalize_issue(test_payload, repository='PowerShell/PowerShell')
issue_id = norm['github_issue_id']
print('5. normalizer.normalize_issue: OK (github_issue_id=' + str(issue_id) + ')')

print('6. graphql_queries: 3 queries loaded')
print()
print('ALL FUNCTIONAL TESTS PASSED')
