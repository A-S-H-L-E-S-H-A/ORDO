# ORDO GitHub Data Ingestion

## Package Purpose

A reliable boundary between GitHub's external issue API and the internal ORDO
components that analyze, retrieve, or present issue data. Implements the
progressive ingestion workflow defined in the project blueprint.

## Quick Start

### 1. Create the feature branch

```bash
git checkout develop
git pull origin develop
git switch -c feature/data-engineer/github-issue-ingestion
```

### 2. Install dependencies

Ensure the ORDO monorepo dependencies are available. The data ingestion
package depends on:

- `packages/storage` — SQLAlchemy models, engine, session factory
- Standard library only (no third‑party HTTP dependencies beyond `requests`)

### 3. Configure environment variables

Create a `.env` or set process environment variables:

```bash
# Required
ORDO_GITHUB_REPOSITORY=PowerShell/PowerShell

# Optional
ORDO_GITHUB_API_BASE_URL=https://api.github.com
GITHUB_TOKEN=ghp_XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX  # for GraphQL auth
ORDO_GITHUB_TIMEOUT_SECONDS=15.0
ORDO_GITHUB_MAX_PAGES=10
ORDO_GITHUB_PER_PAGE=100
ORDO_GITHUB_MAX_ATTEMPTS=3
ORDO_GITHUB_BACKOFF_BASE_SECONDS=0.5
ORDO_GITHUB_BACKOFF_CAP_SECONDS=8.0
```

### 4. Run first‑page ingestion

```bash
python -c "
import asyncio
from packages.data_ingestion.pipeline import run_first_page
from packages.data_ingestion.config import IngestionConfig

async def main():
    config = IngestionConfig.from_env()
    result = await run_first_page(
        repository_input=config.repository,
    )
    print('First-page result:')
    print(json.dumps(result, indent=2))

asyncio.run(main())
"
```

### 5. Resume a continuation run

```bash
python -m packages.data_ingestion.worker cli_continue_sync --run-id 1
```

## Module Overview

| Module | Purpose |
|---|---|
| `config.py` | Load GitHub REST/GraphQL configuration; validate repository identity, API base URL, token, timeout, page size, retry count, and page/request limits. |
| `exceptions.py` | Typed exceptions: `IngestionError`, `ConfigurationError`, `GitHubAPIError`, `ResponseValidationError`, `RecordValidationError`, `PersistenceError`, `SchemaMismatchError`, `IdempotencyError`. |
| `client.py` | Centralize GitHub REST requests; add API version and Accept headers; enforce HTTPS and host allowlisting; use explicit timeouts; implement bounded retries and safe errors; support mocked HTTP sessions for unit tests. |
| `graphql_client.py` | Send authenticated POST requests to ``https://api.github.com/graphql``; pass query variables separately from query text; validate HTTP and GraphQL-level errors; enforce timeout/retry budgets. |
| `graphql_queries.py` | Keep GraphQL documents in one place; repository metadata query; bounded batched issue/PR/user enrichment query; use variables for owner, repository, node IDs, and cursors. |
| `repository_parser.py` | Parse the exact supplied Issues API URL; validate host, scheme, path, owner, and repository; produce canonical ``owner/name``; reject malformed or unapproved URLs. |
| `issue_fetcher.py` | Fetch the first REST page of issues with ``state=all`` and ``per_page=100``; expose a page‑oriented iterator or method; parse the REST ``Link`` header safely; fetch later pages using the exact next link; separate issue objects from PR objects using the ``pull_request`` property; return page metadata, next link, and counts. |
| `validators.py` | Validate minimum required issue fields; validate repository and user objects; validate labels and assignees; validate comment/event/PR shapes; validate timestamp formats; validate GitHub URLs and external IDs; allow legitimate optional/null fields; reject malformed required fields with safe errors. |
| `normalizer.py` | Map supported fields to a stable internal representation; normalize timestamps to timezone‑aware UTC values; preserve null values; normalize users, labels, assignees, comments, events, PRs, reviews, and commits; keep GitHub source facts separate from ORDO analysis. |
| `persistence.py` | Use the existing ``packages/storage`` public API; upsert repository, users, issues, labels, and junction relationships; persist comments/events/PR records only when the live schema can represent them safely; use actual table and column names; respect actual FK and unique constraints; persist each page in one transaction; return inserted/updated/unchanged counts. |
| `sync_state.py` | (Planned) Create and update ``github.sync_runs`` using the actual model/table; track running/completed/partial/failed status supported by the schema; store page/cursor/checkpoint progress only in a verified existing field or approved existing job mechanism; resume from the last committed page; track counters and safe failure categories. |
| `pipeline.py` | Coordinate the end‑to‑end first‑page ingestion; parse repository input; fetch repository metadata; start sync run; fetch first issue page; validate and normalize first‑page records; persist first‑page source data transactionally; verify persistence; return first‑page result promptly; expose a separate continuation entry point for later pages and enrichment. |
| `worker.py` | Provide a resumable continuation entry point for the approved background worker; accept a sync run ID or other approved stable job identifier; load the saved checkpoint; process remaining pages in bounded batches; persist each page transactionally; update progress after each successful page; retry transient failures within limits; mark partial/failed/completed correctly; be safe to restart. |
| `__init__.py` | Package init, re‑export key types. |
| `README.md` | Document package purpose and boundaries, exact REST/GraphQL responsibilities, PowerShell test source, environment configuration keys (names only, never values), how to run first‑page ingestion, how to resume/continue remaining pages, how the worker is invoked, Neon/storage package dependency, target tables and excluded schemas, pagination and rate‑limit behavior, idempotency behavior and schema limitations, test commands. |

## API Reference (high‑level)

### `run_first_page(repository_input, config=None) → dict`

Async orchestration of the first‑page workflow. Returns a dict with:

- ``sync_run_id``: int
- ``repository``: str (``"owner/name"``)
- ``page``: int (always 1)
- ``issues_received``: int
- ``issues_inserted``: int
- ``prs_excluded``: int
- ``next_page_url``: str \| None
- ``sync_status``: str (`"completed"` or `"partial"`)

### `continue_sync(sync_run_id) → dict`

Async resumption from a saved checkpoint. Returns progress summary.

### `IngestionConfig.from_env() → IngestionConfig`

Create configuration from process environment variables.

## Data Flow (first page)

```text
URL validation
  → Sync run start (github.sync_runs, status='running')
  → GraphQL repo metadata → upsert repositories
  → REST issues?state=all&per_page=100
  → Separate ordinary issues from PR objects
  → Validate each payload (validators.py)
  → Normalize to ORDO internal contract (normalizer.py)
  → Persist transactionally (persistence.py):
      - repositories        (ON CONFLICT full_name)
      - github_users        (ON CONFLICT login)
      - issues              (ON CONFLICT github_issue_id)
      - labels              (ON CONFLICT github_label_id)
      - issue_labels        (UniqueConstraint issue_id+label_id)
      - issue_assignees     (UniqueConstraint issue_id+assignee_id)
  → Commit transaction
  → Verify read‑back
  → Sync run → status='completed'
  → Return result to caller
```

## Idempotency

All entity persistence uses `INSERT ... ON CONFLICT DO UPDATE` (or `DO NOTHING`
for junction tables) keyed on confirmed unique constraints. Entities without a
guaranteed unique key in the live schema (`issue_comments`, `issue_events`,
`pull_request_commits`, `pull_request_reviews`) use `ON CONFLICT (id)` and
record duplicate counts in `github.sync_runs.summary` for operational
transparency. **Do not claim guaranteed duplicate‑free ingestion without the
missing external‑ID columns.**

## Known Limitations

| Entity | Limitation | Workaround |
|---|---|---|
| `issue_comments` | No `github_comment_id` column | ON CONFLICT (id); dupes in summary |
| `issue_events` | No `github_event_id` column | ON CONFLICT (id); dupes in summary |
| `pull_request_commits` | No composite unique on (pr_id, sha) | ON CONFLICT (id); dupes in summary |
| `pull_request_reviews` | No composite unique on (pr_id, reviewer_id) | ON CONFLICT (id); dupes in summary |
| `repository_members` | Out of scope | Do not populate from issue authors/assignees/commenters |

## Test Suite

All ordinary unit tests use mocked REST/GraphQL responses and a test
database/session strategy. Live GitHub or Neon calls are never made in the
normal test suite.

Run the existing test suite (when available):

```bash
python -m pytest tests/data_ingestion/ -v
```

## Success Criteria (first‑page milestone)

- First page of up to 100 issues fetched from
  ``https://api.github.com/repos/PowerShell/PowerShell/issues?state=all&per_page=100``
- Pull request objects excluded from the issue count
- Repository metadata fetched via GraphQL and upserted into ``github.repositories``
- Issue author and all referenced users upserted into ``github.github_users``
- All labels upserted into ``github.labels``
- All ordinary issues validated, normalized, and upserted into ``github.issues``
- Issue‑label and issue‑assignee junction rows created with idempotent behavior
- Sync run created with ``status='running'' → updated to ``status='completed'``
- First‑page result returned to caller including sync run ID, repository identity,
  page number, counts, next page existence, and current sync status
- No new tables created, no columns altered, no schemas modified
- All idempotency rules respected (ON CONFLICT DO UPDATE where constraints exist)
- Transaction committed atomically; read‑back verification successful

## Limitations & Roadmap

- Label/assignee extraction from payloads and persistence of junction rows
- GraphQL‑enriched PR relationship data for ``issue_pull_requests``
- Resumable continuation with exact next‑page cursor storage
- Full unit‑test suite (mocked REST/GraphQL)
- Opt‑in live integration test (disposable Neon database)
- README and documentation polish

## Contact / Ownership

- **Primary ownership:** `packages/data_ingestion/`
- **Tests:** `tests/data_ingestion/`
- **Database/schema:** `packages/storage/` (do not modify tables/columns)
- **API contracts:** coordinate with Backend/Integration Engineer for FastAPI
  route integration
