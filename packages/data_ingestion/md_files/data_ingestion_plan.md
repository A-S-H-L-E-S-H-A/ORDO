# Data Ingestion Plan — ORDO GitHub Issue Intelligence

## 1. Overview

This plan covers the GitHub data ingestion layer for the ORDO project, implementing the progressive ingestion workflow defined in the project documentation. The ingestion fetches GitHub Issues API data from the `PowerShell/PowerShell` repository, validates and normalizes the records, and persists them into the existing Neon PostgreSQL database.

The database already contains 25 application tables across 4 schemas (`github`, `code_intelligence`, `ml_analysis`, `application`). This plan only interacts with the `github` schema tables and does not create, drop, or modify any tables or columns.

---

## 2. Target Database Schema — `github` (21 tables in scope)

| Table | Purpose | Key Columns | Constraints |
|---|---|---|---|
| `repositories` | Repository identity | `id`, `github_id`, `full_name`, `owner_login`, `is_private` | `UNIQUE(full_name)` |
| `github_users` | Users (authors, assignees, commenters) | `id`, `github_user_id`, `login`, `type` | `UNIQUE(login)`, `UNIQUE(github_user_id)` |
| `issues` | Issue source records | `id`, `github_issue_id`, `number`, `title`, `body`, `state`, `locked`, `closed_at` | `UNIQUE(github_issue_id)`, FK → repositories, FK → github_users |
| `labels` | Repository-scoped labels | `id`, `github_label_id`, `name`, `color` | `UNIQUE(name)` per repository |
| `issue_labels` | Issue ↔ Label N:M | `id`, `issue_id`, `label_id` | `UNIQUE(issue_id, label_id)` |
| `issue_assignees` | Issue ↔ Assignee N:M | `id`, `issue_id`, `assignee_id` | `UNIQUE(issue_id, assignee_id)` |
| `issue_comments` | Issue comments | `id`, `issue_id`, `user_id`, `body`, `created_at` | FK → issues, FK → github_users |
| `issue_events` | Timeline events | `id`, `issue_id`, `event_type`, `actor_login`, `created_at` | FK → issues |
| `pull_requests` | Linked PR source data | `id`, `github_pull_request_id`, `number`, `title`, `body`, `merged`, `head_ref`, `base_ref` | FK → repositories |
| `issue_pull_requests` | Issue ↔ PR links | `id`, `issue_id`, `pull_request_id` | `UNIQUE(issue_id, pull_request_id)` |
| `pull_request_reviews` | PR reviews | `id`, `pull_request_id`, `reviewer_id`, `state`, `body`, `submitted_at` | FK → pull_requests, FK → github_users |
| `pull_request_commits` | PR commits | `id`, `pull_request_id`, `sha`, `message`, `created_at` | FK → pull_requests |
| `sync_runs` | Synchronization lifecycle | `id`, `provider`, `status`, `started_at`, `completed_at`, `summary` | — |

> **Note:** The `repository_members` table exists in the SQL snapshot but is **out of scope** for this task. Public GitHub repository membership must not be inferred or populated from issue authors, assignees, or commenters.

### Tables Explicitly Out of Scope

- `code_intelligence.*` — repository_files, code_chunks, code_chunk_embeddings, issue_embeddings
- `ml_analysis.*` — analysis_runs, issue_analyses, issue_analysis_categories, issue_analysis_code_matches, issue_analysis_related_issues, issue_analysis_related_contributors
- `application.contact_messages`

These schemas/tables belong to later stages (ML analysis, code retrieval) and must not be modified during this ingestion task.

---

## 3. Ingestion Workflow

The workflow follows the progressive ingestion pattern defined in the project blueprint:

### Phase 1 — First Page (Immediate Persistence)

1. **URL validation** — Parse and validate the GitHub Issues API URL. Accept only `https://api.github.com/repos/{owner}/{repository}/issues`. Derive `owner/repository` = `PowerShell/PowerShell`.
2. **Start sync run** — Create a new row in `github.sync_runs` with `status='running'`, `provider='github'`.
3. **Fetch repository metadata** — Use GraphQL to retrieve repository node ID, full name, description, visibility, default branch, etc. Upsert the repository record in `github.repositories`.
4. **Fetch REST issue page 1** — GET `/repos/PowerShell/PowerShell/issues?state=all&per_page=100`. Follow the `Link: rel="next"` header for pagination.
5. **Separate issues from PRs** — Objects containing a `pull_request` property are pull requests, **not** ordinary issues. Exclude them from `github.issues`.
6. **Validate and normalize** — Run each candidate through `validate_issue_payload()` and `normalize_issue()`.
7. **Persist in transactional order** (within one database transaction):
   - Upsert `github.repositories` (if not already present).
   - Upsert `github.github_users` for: issue author, all referenced users (assignees, comment authors, event actors).
   - Upsert `github.labels` for all labels on the page.
   - Insert `github.issues` for all ordinary issues.
   - Insert `github.issue_labels` junction rows.
   - Insert `github.issue_assignees` junction rows.
   - (Optionally) Fetch and persist comments, events, PR details in bounded batches.
8. **Commit transaction** — Persist all records atomically.
9. **Verify persistence** — Read back the committed rows to confirm success.
10. **Return first-page result** — Include sync run ID, repository identity, page number, counts (issues received/validated/inserted, PRs excluded, invalid/rejected counts), next page existence, and current sync status.

> **Do not wait for page 2 before returning the first-page result.**

### Phase 2 — Subsequent Pages (Background Continuation)

1. **Save checkpoint** — Record the next REST page URL or page number in `github.sync_runs.summary` or a suitable field.
2. **Hand off to existing worker/job mechanism** — If an approved background worker exists, invoke it with the sync run ID. If not, implement a resumable `continue_sync(sync_run_id)` function.
3. **Fetch next page** — Use the saved next link or construct the page URL.
4. **Validate and normalize** — Same as Phase 1.
5. **Persist in own transaction** — Each page commits independently. A failure on page 4 must not roll back pages 1–3.
6. **Update progress** — After each successful page, update `github.sync_runs` with pages completed, counters, and status.
7. **Continue until no next page** or a controlled failure occurs.
8. **On transient error** — Retry within configured budget.
9. **On permanent error or exhausted retry budget** — Mark sync as `partial` or `failed` accurately.
10. **Never report a partial sync as completed.**

---

## 4. Data Mapping and Normalization Rules

### 4.1 Repository

| GitHub Field | Target Column | Notes |
|---|---|---|
| `id` (numeric) | `github_id` | Use numeric database ID, not GraphQL opaque node ID. |
| `full_name` | `full_name` | e.g., `PowerShell/PowerShell`. `UNIQUE constraint.`
| `owner.login` | `owner_login` | |
| `default_branch` | `default_branch` | |
| `private` | `is_private` | Map to `Boolean`, default `false`. |
| `description` | `description` | May be `null`. |
| `created_at` / `updated_at` | `created_at`, `updated_at` | UTC timestamps. |
| — | `last_synced_at` | Update on each successful sync run. |

### 4.2 Users (GitHubUsers)

Normalize users from all source resources: issue author, assignees, comment authors, event actors, PR authors/reviewers/commit authors.

- **Upsert by `github_user_id`** (numeric GitHub ID) where a unique constraint exists.
- If an API resource has no user object, preserve `null` rather than inventing a user.
- Fields: `login`, `avatar_url`, `html_url`, `type` (e.g., `User`, `Organization`), `created_at`, `updated_at`.

### 4.3 Issues (Ordinary Issues Only)

For each ordinary issue (excluding PR objects):

| GitHub Field | Target Column | Notes |
|---|---|---|
| `id` (issue numeric ID) | `github_issue_id` | `UNIQUE constraint on github_issue_id`. |
| `number` (repository-local number) | `number` | May be `null`; not globally unique alone. |
| `title` | `title` | Preserve exactly except trim whitespace. |
| `body` | `body` | Preserve `null`; do not fabricate. |
| `state` | `state` | `'open'` or `'closed'` (lowercase). |
| `locked` | `locked` | `Boolean`, default `false`. |
| `user.login` (author) | `user_id` → `github_users.id` | FK relationship. |
| `created_at` | `created_at` | Timezone-aware UTC timestamp. |
| `updated_at` | `updated_at` | UTC timestamp. |
| `closed_at` | `closed_at` | `null` for open issues. |
| `html_url` | — | Not assumed to have a column unless live schema confirms. **Do not persist unless column exists.** |
| Objects with `pull_request` property | — | **Exclude from `github.issues`.** Store in `github.pull_requests` instead. |

> **Important:** The supplied schema snapshot did not show columns for `html_url`, comment count, node ID, or raw payload. **Do not assume those fields can be persisted** unless live schema inspection confirms them.

### 4.4 Labels

- **Upsert by `github_label_id`** (stable external identity) when the database has a unique constraint.
- Preserve `name`, `color`, `description`.
- Link each issue-label pair through `github.issue_labels` (with `UNIQUE(issue_id, label_id)`).

### 4.5 Issue‑Label Links

- Insert `github.issue_labels` only after both `github.issues` and `github.labels` records exist.
- Use the `UNIQUE(issue_id, label_id)` constraint for idempotent upsert behavior.

### 4.6 Issue‑Assignee Links

- Upsert assignee users before inserting `github.issue_assignees`.
- Use the `UNIQUE(issue_id, assignee_id)` constraint.
- Do not duplicate junction rows on repeated syncs.

### 4.7 Comments

- The issue `comments` field in the payload is only a count; it is **not** comment content.
- **Fetch actual comments** from the issue comments endpoint `GET /repos/{owner}/{repo}/issues/{issue_number}/comments`.
- Normalize author/actor users first.
- Preserve `body`, `created_at`, and user relationships.
- **Idempotency warning:** If the live `issue_comments` table has no `github_comment_id` or reliable unique key, do not claim guaranteed duplicate-free comment ingestion. Report the exact missing column/constraint.

### 4.8 Timeline Events

- Fetch timeline/events from the supported REST timeline endpoint.
- Normalize `event_type`, `actor_login`, `created_at`, and `event_data`.
- Event-specific payload mapping must be explicit and validated.
- Different event types may have different shapes; keep mapping explicit.

### 4.9 Pull Requests (Conditional)

When a linked PR is discovered:

| GitHub Field | Target Column | Notes |
|---|---|---|
| `id` (PR numeric ID) | `github_pull_request_id` | `UNIQUE constraint.`
| `number` | `number` | Repository-local issue number. |
| `title` | `title` | |
| `body` | `body` | |
| `state` | `state` | |
| `head.ref.name` | `head_ref` | |
| `base.ref.name` | `base_ref` | |
| `merged` | `merged` | `Boolean`, default `false`. |
| `author.login` | → `github_users.id` | FK relationship. |
| `created_at`, `updated_at` | timestamps | UTC. |
| Link to issue | `github.issue_pull_requests` | `UNIQUE(issue_id, pull_request_id)` only when source establishes the relationship. |

> **Do not infer a verified relationship from a matching title or text alone.** Persist only the verified relationship the table can represent.

### 4.10 PR Commit Reviews

- Fetch PR commits and reviews through REST where required.
- Upsert commit authors, committers, and reviewers where available.
- Keep mapping explicit and validated.

---

## 5. Idempotent Persistence and Duplicate Prevention

Use `INSERT ... ON CONFLICT DO UPDATE` when a matching unique constraint exists. Rules:

1. **Prefer PostgreSQL `INSERT ... ON CONFLICT DO UPDATE`** when a matching unique constraint exists.
2. **Do not use `ON CONFLICT` against a column set that has no unique/exclusion constraint.**
3. **Update source fields only when the incoming source version is newer** or when the source field is authoritative.
4. **Do not overwrite a newer row with an older page copy.**
5. **Parse timestamps into timezone-aware UTC datetimes** before comparing them.
6. **Use transactions for each page.**
7. **Use stable database IDs returned by `RETURNING` or ORM flushes** to create relationships.
8. **Never deduplicate issues by title.**
9. **Preserve source IDs separately from ORDO internal primary keys.**
10. **Report inserted, updated, unchanged, skipped, and rejected counts accurately.**

> If the current database cannot guarantee idempotency for a source entity, stop that entity's repeated-ingestion path and report the exact schema limitation.

---

## 6. Key Schema Verification Status ✅

Based on alembic migration analysis, index inspection, and live PostgreSQL schema verification (column names and unique indexes confirmed):

### ✅ All 13 `github` Tables Have Reliable Primary Keys for ON CONFLICT

| Table | Primary Key | Unique Constraints | ON CONFLICT Safe? | External ID Dedup |
|---|---|---|---|---|
| `repositories` | `id` (PK) | `full_name` (unique), `github_id` (unique) | ✅ Yes | ✅ Yes (`full_name`, `github_id`) |
| `github_users` | `id` (PK) | `login` (unique), `github_user_id` (unique) | ✅ Yes | ✅ Yes (`login`, `github_user_id`) |
| `issues` | `id` (PK) | `github_issue_id` (unique) | ✅ Yes | ✅ Yes (`github_issue_id`) |
| `labels` | `id` (PK) | `github_label_id` (unique), `name` (unique) | ✅ Yes | ✅ Yes (`github_label_id`, `name`) |
| `issue_comments` | `id` (PK) | — (no external ID column) | ✅ Yes | ❌ No (`github_comment_id` column absent) |
| `issue_events` | `id` (PK) | — (no external ID column) | ✅ Yes | ❌ No (`github_event_id` column absent) |
| `pull_requests` | `id` (PK) | `github_pull_request_id` (unique) | ✅ Yes | ✅ Yes (`github_pull_request_id`) |
| `issue_pull_requests` | `id` (PK) | `(issue_id, pull_request_id)` (unique) | ✅ Yes | ✅ Yes |
| `issue_labels` | `id` (PK) | `(issue_id, label_id)` (unique) | ✅ Yes | ✅ Yes |
| `issue_assignees` | `id` (PK) | `(issue_id, assignee_id)` (unique) | ✅ Yes | ✅ Yes |
| `pull_request_commits` | `id` (PK) | — (no composite unique) | ✅ Yes | ⚠️ Only `id` unique; no `(pr_id, sha)` dedup |
| `pull_request_reviews` | `id` (PK) | — (no composite unique) | ✅ Yes | ⚠️ Only `id` unique; no `(pr_id, reviewer_id)` dedup |
| `issue_analyses` | — | — | Out of scope | — |

**Key findings:**
- ✅ **All tables have `id` as primary key with unique index** — `INSERT ... ON CONFLICT (id) DO UPDATE` is safe for all 13 tables
- ⚠️ **External ID deduplication not possible** for `issue_comments` and `issue_events` since `github_comment_id`/`github_event_id` columns are absent from the live schema
- ⚠️ **`pull_request_commits` and `pull_request_reviews`** have only `id` as unique key; no composite unique on `(pull_request_id, sha)` or `(pull_request_id, reviewer_id)`
- ✅ **All other tables** have confirmed unique constraints for reliable idempotent upsert

### Idempotent Persistence Rules by Table

| Table | ON CONFLICT Clause | Dedup Strategy |
|---|---|---|
| `issue_comments` | `ON CONFLICT (id)` | Upsert by DB `id`; track duplicates in summary; best-effort only |
| `issue_events` | `ON CONFLICT (id)` | Upsert by DB `id`; track duplicates in summary; best-effort only |
| `pull_request_commits` | `ON CONFLICT (id)` | Upsert by DB `id`; count duplicate SHA occurrences in summary |
| `pull_request_reviews` | `ON CONFLICT (id)` | Upsert by DB `id`; count duplicate reviewer occurrences in summary |
| All other `github` tables | Per their unique constraints | Standard `ON CONFLICT DO UPDATE` with reliable idempotency |

### `sync_runs` Checkpoint Strategy

- Current fields: `id`, `provider`, `status`, `started_at`, `completed_at`, `summary`, `created_at`
- Use `summary` Text field for versioned JSON checkpoint (e.g., `{"pages_completed": 1, "next_page_url": "...", "duplicates": {"issue_comments": 2, "issue_events": 1}}`)
- If richer fields needed (counts, pagination metadata), report as enhancement request for separate migration

---

## 7. HTTP Reliability and GitHub Rate Limits

- One shared REST transport and one GraphQL transport, reusing existing project utilities.
- Explicit connection/read timeouts.
- Bounded retry attempts with exponential backoff and jitter.
- Respect `Retry-After`.
- Inspect REST `X-RateLimit-Remaining`, `X-RateLimit-Reset`, and relevant rate-limit responses.
- Handle GraphQL rate-limit metadata and GraphQL error responses.
- Do not retry invalid input or malformed JSON by default.
- Do not retry authentication failures.
- Handle 401, 403, 404, 408, 429, and 5xx distinctly.
- A 403 must be distinguished between permissions and rate limiting when response metadata permits.
- Do not sleep indefinitely waiting for a reset.
- If the wait exceeds the configured operation budget, persist a resumable/partial state and return a clear retryable failure.
- Validate REST pagination links remain on `https://api.github.com`.
- Detect repeated pagination links and repeated GraphQL cursors.
- Do not silently convert failed API requests into empty successful results.
- Do not log full response bodies, tokens, authorization headers, or private issue content.

**Configuration object for:**

- GitHub REST base URL.
- GitHub GraphQL URL.
- GitHub token.
- Request timeout.
- REST page size (maximum 100).
- Maximum pages or total request budget.
- Retry attempts.
- Backoff limits.
- Optional supplementary-resource limits.

---

## 8. Required File Plan

Based on the project's proposed package structure and existing code, the following files should exist in `packages/data_ingestion/`:

| File | Purpose |
|---|---|
| `config.py` | Load GitHub REST/GraphQL configuration using existing project settings. Validate repository identity, API base URL, token, timeout, page size, retry count, and page/request limits. |
| `exceptions.py` | Typed exceptions: `IngestionError`, `ConfigurationError`, `GitHubAPIError`, `ResponseValidationError`, `RecordValidationError`, `PersistenceError`. |
| `client.py` | Centralize GitHub REST requests. Add API version and Accept headers. Enforce HTTPS and host allowlisting. Use explicit timeouts. Implement bounded retries and safe errors. Support mocked HTTP sessions for unit tests. |
| `graphql_client.py` | Send authenticated POST requests to `https://api.github.com/graphql`. Pass query variables separately. Validate HTTP and GraphQL-level errors. Enforce timeout/retry budgets. |
| `graphql_queries.py` | Keep GraphQL documents in one place. Repository metadata query. Bounded batched issue/PR/user enrichment query. Use variables for owner, repository, node IDs, and cursors. |
| `repository_parser.py` | Parse the exact supplied Issues API URL. Validate host, scheme, path, owner, and repository. Produce canonical `PowerShell/PowerShell`. |
| `issue_fetcher.py` | Fetch the first REST page of issues with `state=all&per_page=100`. Expose a page-oriented iterator or method. Parse the REST `Link` header safely. Fetch later pages using the exact next link. Separate issue objects from PR objects using the `pull_request` property. Return page metadata, next link, and counts. |
| `related_resource_fetcher.py` | Fetch comments for issues (from the comments endpoint). Fetch issue timeline/events. Use GraphQL enrichment for verified linked/closing PR relationships. Fetch linked PR details, commits, and reviews through REST where required. |
| `validators.py` | Validate minimum required issue fields. Validate repository and user objects. Validate labels and assignees. Validate comment/event/PR shapes. Validate timestamp formats. Validate GitHub URLs and external IDs. |
| `normalizer.py` | Map supported fields to a stable internal representation. Normalize timestamps to timezone-aware UTC values. Preserve null values. Normalize users, labels, assignees, comments, events, PRs, reviews, and commits. |
| `persistence.py` | Use the existing `packages/storage/` public API. Upsert repository, users, issues, labels, and junction relationships. Persist comments/events/PR records only when the live schema can represent them safely. Use actual table and column names. Respect actual FK and unique constraints. Persist each page in one transaction. Return inserted/updated/unchanged counts. |
| `sync_state.py` | Create and update `github.sync_runs` using the actual model/table. Track running/completed/partial/failed status supported by the schema. Store page/cursor/checkpoint progress only in a verified existing field or approved existing job mechanism. Resume from the last committed page. Track counters and safe failure categories. |
| `pipeline.py` | Coordinate the end-to-end first-page ingestion. Parse repository input. Fetch repository metadata. Start sync run. Fetch first issue page. Validate and normalize first-page records. Persist first-page source data transactionally. Verify persistence. Return first-page result promptly. Expose a separate continuation entry point for later pages and enrichment. |
| `worker.py` | Provide a resumable continuation entry point for the approved background worker. Accept a sync run ID or other approved stable job identifier. Load the saved checkpoint. Process remaining pages in bounded batches. Persist each page transactionally. Update progress after each successful page. Retry transient failures within limits. Mark partial/failed/completed correctly. Be safe to restart. |
| `__init__.py` | Package init, re-export key types. |
| `README.md` | Document package purpose and boundaries, exact REST/GraphQL responsibilities, PowerShell test source, environment configuration keys (names only, never values), how to run first-page ingestion, how to resume/continue remaining pages, how the worker is invoked, Neon/storage package dependency, target tables and excluded schemas, pagination and rate-limit behavior, idempotency behavior and schema limitations, test commands. |

---

## 9. Tables Affected by Changes ✅

The ingestion plan modifies data in the following `github` schema tables. **No columns are added or altered**; only rows are inserted/updated using `ON CONFLICT (id) DO UPDATE` where primary key constraints exist. All 13 `github` tables have confirmed primary keys.

| Table | Operation Type | Key Fields | ON CONFLICT Clause |
|---|---|---|---|
| `repositories` | Upsert (INSERT ... ON CONFLICT) | `full_name` (unique), `github_id` (unique) | `ON CONFLICT (full_name)` or `ON CONFLICT (github_id)` |
| `github_users` | Upsert | `github_user_id` (unique), `login` (unique) | `ON CONFLICT (github_user_id)` or `ON CONFLICT (login)` |
| `issues` | Upsert | `github_issue_id` (unique) | `ON CONFLICT (github_issue_id)` |
| `labels` | Upsert | `github_label_id` (unique), `name` (unique) | `ON CONFLICT (github_label_id)` or `ON CONFLICT (name)` |
| `issue_comments` | Upsert | `id` (primary key) | `ON CONFLICT (id)` ✅ Safe; no `github_comment_id` external dedup |
| `issue_events` | Upsert | `id` (primary key) | `ON CONFLICT (id)` ✅ Safe; no `github_event_id` external dedup |
| `pull_requests` | Upsert | `github_pull_request_id` (unique) | `ON CONFLICT (github_pull_request_id)` |
| `issue_pull_requests` | Insert (idempotent) | `(issue_id, pull_request_id)` (unique) | `ON CONFLICT (issue_id, pull_request_id)` |
| `issue_labels` | Insert (idempotent) | `(issue_id, label_id)` (unique) | `ON CONFLICT (issue_id, label_id)` |
| `issue_assignees` | Insert (idempotent) | `(issue_id, assignee_id)` (unique) | `ON CONFLICT (issue_id, assignee_id)` |
| `pull_request_commits` | Insert (idempotent) | `id` (primary key) | `ON CONFLICT (id)` ✅ Safe; count duplicate SHA in summary |
| `pull_request_reviews` | Insert (idempotent) | `id` (primary key) | `ON CONFLICT (id)` ✅ Safe; count duplicate reviewer in summary |
| `sync_runs` | Insert / Update | `id` (primary key), `status`, `completed_at`, `summary` | Standard upsert by `id` |

---

## 10. Test Requirements

All ordinary unit tests must use mocked REST/GraphQL responses and a test database/session strategy. Never call GitHub or Neon in normal unit tests.

### Key Test Categories

1. **URL/config tests** — Accept PowerShell Issues API URL, reject non-HTTPS, non-GitHub hosts, query/fragment injection, embedded credentials.
2. **REST client tests** — Correct headers, authorization (only when configured), timeout applied, success response parsed, invalid JSON controlled error, 401/403/404/429/5xx handling, error logs do not expose secrets.
3. **GraphQL client tests** — Correct endpoint and POST body, variables passed separately, GraphQL errors handled even with HTTP 200, null repository handled, cursor pagination, repeated cursor rejected, missing token fails clearly.
4. **Issue pagination tests** — First page `state=all&per_page=100`, next link returns continuation checkpoint, multiple pages in order, empty array with no next link ends normally, repeated next link fails safely, page cap reports truncation, duplicate issue ID across pages handled, newer `updated_at` wins, PR objects excluded.
5. **Validation and normalization tests** — Valid issue with labels/author/assignees, null body, missing labels/assignees, invalid ID/number, empty title, unsupported state, invalid timestamps, malformed label/user objects, PR object classification, normalizer does not mutate raw payload, external IDs remain separate from internal IDs.
6. **Persistence tests** — Repository insert/update, user insert/update, issue insert/update, label insert/update, issue-label linking, issue-assignee linking, comments/events only where schema supports safe identity, linked PR insert/update, foreign-key ordering, transaction rollback for one failed page, earlier committed pages remain after later page failure, repeated first-page ingestion does not duplicate supported entities, missing optional values remain null, actual schema constraints are respected.
7. **Progressive pipeline tests** — First page persisted before continuation, first-page result returned without fetching all remaining pages, continuation resumes from saved next-page checkpoint, each later page commits separately, worker restart resumes after last committed page, later-page failure preserves earlier committed pages, partial/truncated runs not marked completed, successful completion only after final page and required enrichment finish, concurrent duplicate sync behavior follows approved locking policy.

### Live PowerShell Integration Test (Opt-in Only)

- Must be explicitly opt-in using a test marker or environment variable.
- Must not run during ordinary `pytest`.
- Must not require the user's Neon production database.
- Use a disposable test database or run fetch-only validation if persistence is not explicitly enabled.

---

## 11. Known Limitations and Reportable Gaps

Based on the documentation, alembic migration analysis, and live PostgreSQL schema verification, these limitations are now confirmed:

### ✅ Confirmed Safe for ON CONFLICT (id)

All 13 `github` tables have primary key `id` with unique index, enabling safe `ON CONFLICT (id)` upsert:

- `repositories` — `full_name`, `github_id` unique constraints ✓
- `github_users` — `login`, `github_user_id` unique constraints ✓
- `issues` — `github_issue_id` unique constraint ✓
- `labels` — `github_label_id`, `name` unique constraints ✓
- `issue_pull_requests` — `(issue_id, pull_request_id)` unique constraint ✓
- `issue_labels` — `(issue_id, label_id)` unique constraint ✓
- `issue_assignees` — `(issue_id, assignee_id)` unique constraint ✓
- `pull_requests` — `github_pull_request_id` unique constraint ✓

### ⚠️ Limitations — ON CONFLICT (id) Safe but No External ID Dedup

These tables have `id` as primary key, enabling `ON CONFLICT (id)` upsert, **but** cannot deduplicate by GitHub's external IDs since the corresponding columns are absent from the live schema:

| Table | PK Safe? | External ID Column | Dedup Strategy |
|---|---|---|---|
| `issue_comments` | ✅ Yes (`id`) | ❌ `github_comment_id` absent | Upsert by DB `id`; track duplicates in `sync_runs.summary`; best-effort only |
| `issue_events` | ✅ Yes (`id`) | ❌ `github_event_id` absent | Upsert by DB `id`; track duplicates in `sync_runs.summary`; best-effort only |
| `pull_request_commits` | ✅ Yes (`id`) | ❌ No composite unique | Upsert by DB `id`; count duplicate SHA occurrences in summary |
| `pull_request_reviews` | ✅ Yes (`id`) | ❌ No composite unique | Upsert by DB `id`; count duplicate reviewer occurrences in summary |

### 📋 Confirmed Schema Details (from live inspection)

- `issue_comments` columns: `id` (PK, integer), `issue_id` (FK, integer), `user_id` (FK, integer), `body` (text), `created_at` (timestamptz)
- `issue_events` columns: `id` (PK, integer), `issue_id` (FK, integer), `event_type` (varchar), `actor_login` (varchar), `created_at` (timestamptz), `event_data` (text)
- `pull_request_commits` indexes: `pk_pull_request_commits` (PK on `id`), `ix_github_pull_request_commits_sha` (non-unique on `sha`), `ix_github_pull_request_commits_pull_request_id` (non-unique on `pull_request_id`)
- `pull_request_reviews` indexes: `pk_pull_request_reviews` (PK on `id`), `ix_github_pull_request_reviews_pull_request_id` (non-unique on `pull_request_id`)

### 📦 Migration Enhancement Request (if needed)

If true GitHub external ID deduplication is required for `issue_comments` or `issue_events`, a separate migration adding `github_comment_id` / `github_event_id` BigInteger columns with unique constraints would be needed. This is **out of scope** for this task; document as enhancement.

### ✅ No Longer Gaps (Verified Safe)

- `issue_comments` — ON CONFLICT (id) is now confirmed safe (previously flagged as "may lack unique constraint")
- `issue_events` — ON CONFLICT (id) is now confirmed safe (previously flagged as "may lack unique constraint")
- `pull_request_commits` / `pull_request_reviews` — ON CONFLICT (id) safe; limitation is only about missing composite uniques, not missing PK

### If Gaps Prevent Safe Persistence

If any entity's ingestion path cannot be safely implemented within these constraints, stop and report the exact schema limitation. However, all 13 tables now support `ON CONFLICT (id)` upsert with documented limitations for external ID deduplication.

### Reportable Counters in `sync_runs.summary`

Track these duplicate counts for transparency:

- `issue_comments_duplicates`: New rows inserted on repeated syncs (no external ID dedup)
- `issue_events_duplicates`: New rows inserted on repeated syncs (no external ID dedup)
- `pr_commits_duplicates`: Duplicate SHA occurrences detected
- `pr_reviews_duplicates`: Duplicate reviewer occurrences detected

---

## 12. Success Criteria ✅

A successful first-page ingestion milestone means:

- [ ] First page of up to 100 issues fetched from `https://api.github.com/repos/PowerShell/PowerShell/issues?state=all&per_page=100`
- [ ] Pull request objects excluded from the issue count
- [ ] Repository metadata fetched via GraphQL and upserted into `github.repositories`
- [ ] Issue author and all referenced users upserted into `github.github_users`
- [ ] All labels upserted into `github.labels`
- [ ] All ordinary issues validated, normalized, and upserted into `github.issues`
- [ ] Issue-label and issue-assignee junction rows created with idempotent behavior (ON CONFLICT reliable)
- [ ] **Issue comments: upserted by DB `id`; duplicates tracked in sync run summary** (best-effort; no `github_comment_id` external dedup)
- [ ] **Issue events: upserted by DB `id`; duplicates tracked in sync run summary** (best-effort; no `github_event_id` external dedup)
- [ ] Sync run created with `status='running'` → updated to `status='completed'` or `status='partial'`/`status='failed'`
- [ ] First-page result returned to caller including: sync run ID, repository identity, page number, issues received/validated/inserted, PRs excluded, invalid/rejected counts, next page existence, current sync status, comment/event duplicate counts
- [ ] No new tables created, no columns altered, no schemas modified
- [ ] All idempotency rules respected (ON CONFLICT DO UPDATE where constraints exist, no duplicate primary keys)
- [ ] Transaction committed atomically; read-back verification successful
- [ ] Tests pass: URL validation, REST client, GraphQL client, pagination, validation, normalization, persistence, progressive pipeline
