"""ORTDO GitHub Issue Intelligence - Data Ingestion Package.
.. contents:: Table of contents:
   :depth: 2
   :local:

Package Purpose
---------------
A boundary between GitHub's external issue API and the internal ORDO components
that analyze, retrieve, or present issue data. Implements the progressive
ingestion workflow defined in the project blueprint.

Key Modules
-----------
- :mod:`config` — Configuration and settings validation.
- :mod:`exceptions` — Typed errors without credential exposure.
- :mod:`client` — Centralized GitHub REST HTTP client with retries, timeouts,
  and rate-limit handling.
- :mod:`graphql_client` — Authenticated GraphQL requests.
- :mod:`graphql_queries` — GraphQL query documents.
- :mod:`repository_parser` — URL parsing and identity validation.
- :mod:`issue_fetcher` — Page-oriented issue fetching with PR separation.
- :mod:`validators` — Payload shape and type validation.
- :mod:`normalizer` — Mapping to stable internal representation.
- :mod:`persistence` — ON CONFLICT upserts using the ``packages/storage`` API.
- :mod:`sync_state` — Sync-run lifecycle and checkpoint management.
- :mod:`pipeline` — First-page ingestion coordination.
- :mod:`worker` — Resumable continuation entry point.

Major Data Flows
----------------
1. **First-page ingestion** (:func:`pipeline.run_first_page`):
   URL validation → sync run start → GraphQL repo metadata → REST page 1
   → validate/normalize → transactional persistence → result return.

2. **Continuation** (:func:`worker.continue_sync`):
   Checkpoint load → remaining pages → transactional persist → progress update.

3. **Entity‑specific persistence** (all ON CONFLICT ‑ idempotent):
   - repositories: ON CONFLICT (full_name)
   - users: ON CONFLICT (login)
   - issues: ON CONFLICT (github_issue_id)
   - labels: ON CONFLICT (github_label_id)
   - issue_labels: UniqueConstraint (issue_id, label_id)
   - issue_assignees: UniqueConstraint (issue_id, assignee_id)
   - pull_requests: ON CONFLICT (github_pull_request_id)
   - issue_pull_requests: UniqueConstraint (issue_id, pull_request_id)
   - pull_request_commits: ON CONFLICT (id) — dupes tracked in summary
   - pull_request_reviews: ON CONFLICT (id) — dupes tracked in summary
   - issue_comments: ON CONFLICT (id) — dupes tracked in summary
     (no github_comment_id column → best‑effort only)
   - issue_events: ON CONFLICT (id) — dupes tracked in summary
     (no github_event_id column → best‑effort only)

IDempotency Strategy
--------------------
All entities use PostgreSQL ``INSERT ... ON CONFLICT DO UPDATE`` (or `DO NOTHING`
for junction tables) keyed on the database primary key or a confirmed unique
constraint. Entities without a guaranteed unique key in the live schema (`issue_comments`,
`issue_events`, `pull_request_commits`, `pull_request_reviews`) use ON CONFLICT (id)
and record duplicate counts in ``github.sync_runs.summary`` for operational
transparency. Users must not claim guaranteed duplicate‑free ingestion without
the missing external‑ID columns.

Configuration
-------------
Environment variables (via ``IngestionConfig.from_env()``):
- ``ORDO_GITHUB_REPOSITORY`` — required, format ``owner/name``
- ``ORDO_GITHUB_API_BASE_URL`` — defaults to ``https://api.github.com``
- ``GITHUB_TOKEN`` — optional, for GraphQL auth
- ``ORDO_GITHUB_TIMEOUT_SECONDS`` — default 15.0
- ``ORDO_GITHUB_MAX_PAGES`` — default 10
- ``ORDO_GITHUB_PER_PAGE`` — default 100
- ``ORDO_GITHUB_MAX_ATTEMPTS`` — default 3
- ``ORDO_GITHUB_BACKOFF_BASE_SECONDS`` — default 0.5
- ``ORDO_GITHUB_BACKOFF_CAP_SECONDS`` — default 8.0

.. _test‑suite:
Test Suite
----------
All ordinary unit tests use mocked REST/GraphQL responses and a test
database/session strategy. Live GitHub or Neon calls are never made in the
normal test suite.

.. _success‑criteria:
Success Criteria (first‑page milestone)
---------------------------------------
- First page of up to 100 issues fetched from
  ``https://api.github.com/repos/PowerShell/PowerShell/issues?state=all&per_page=100``
- Pull request objects excluded from the issue count
- Repository metadata fetched via GraphQL and upserted into ``github.repositories``
- Issue author and all referenced users upserted into ``github.github_users``
- All labels upserted into ``github.labels``
- All ordinary issues validated, normalized, and upserted into ``github.issues``
- Sync run created with ``status='running'`` → updated to ``status='completed'``
- First-page result returned to caller including sync run ID, repository identity,
  page number, counts, next page existence, and current sync status
- No new tables created, no columns altered, no schemas modified
- All idempotency rules respected (ON CONFLICT DO UPDATE where constraints exist)
- Transaction committed atomically; read‑back verification successful

.. _limitations‑known:
Known Limitations
-----------------
- ``issue_comments``: No ``github_comment_id`` column → ON CONFLICT (id) only;
  duplicate counts tracked in sync run summary (best‑effort).
- ``issue_events``: No ``github_event_id`` column → same best‑effort pattern.
- ``pull_request_commits`` / ``pull_request_reviews``: Only ``id`` has a unique
  constraint; no composite unique on ``(pull_request_id, sha)`` or
  ``(pull_request_id, reviewer_id)`` → dupes tracked in summary.
- ``repository_members``: Explicitly out of scope; must not be populated from
  issue authors, assignees, or commenters.

Roadmap (post‑milestone)
------------------------
- Add label/assignee extraction from issue payloads and persist
  ``issue_labels`` / ``issue_assignees`` junction rows.
- Implement GraphQL‑enriched PR relationship data for ``issue_pull_requests``.
- Add resumable continuation with exact next‑page cursor storage in
  ``sync_runs.summary``.
- Add live‑test suite (opt‑in) against a disposable test database.
- Populate ``README.md`` with commands, env vars, and usage examples.

References
----------
- ORDO Project Requirements and Scope Blueprint
- ORDO System Architecture Technical Design Blueprint
- ORDO Data Engineer Blueprint (Phase 1–3 data workflow)
- ORDO Database and Data Storage Engineer Blueprint
- GitHub REST API documentation: /repos/{owner}/{repo}/issues
- GitHub GraphQL API documentation: repository node, issue node
"""

# Place the core public types up front so they're available without
# triggering the persistence dependency chain.
from .config import IngestionConfig  # noqa: F401

#: Backwards‑compatibility alias: new code should use ``IngestionConfig``.
IngestionConfiguration = IngestionConfig

# Import the remaining modules.  We do this at the package level so that
# ``__dir__()` and ``help(packages.data_ingestion)`` work, but because some
# modules (notably ``persistence``) depend on ``packages.storage`` we guard
# the import so that the package can be browsed even when the storage layer
# is not yet on the path.
#
# The pattern below uses a try/except so that a simple
# ``import packages.data_ingestion`` does not raise if storage is missing;
# individual names can still be imported directly from the sub‑module,
# e.g. ``from packages.data_ingestion.persistence import upsert_repository``.
for _mod_name in (
    "client",
    "graphql_client",
    "repository_parser",
    "issue_fetcher",
    "validators",
    "normalizer",
    "pipeline",
    "worker",
):
    try:
        exec(f"from . import {_mod_name}")
    except ImportError:
        pass
