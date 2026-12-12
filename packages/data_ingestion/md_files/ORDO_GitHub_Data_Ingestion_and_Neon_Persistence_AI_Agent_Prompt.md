# ORDO GitHub Data Ingestion and Neon PostgreSQL Persistence — AI Agent Implementation Prompt

**Project:** ORDO — AI-powered GitHub Issue Intelligence Platform  
**Role:** Data Engineer / GitHub Ingestion Engineer  
**Target repository:** Existing ORDO repository  
**Initial source:** `https://api.github.com/repos/PowerShell/PowerShell/issues`  
**Database:** Existing Neon PostgreSQL database with four schemas and 25 application tables  
**Allowed GitHub interfaces for this task:** GitHub REST API and GitHub GraphQL API only  
**Explicitly excluded:** GitHub Webhooks, ML/LLM analysis, code retrieval, embeddings, and frontend implementation

---

# 0. Instructions to the AI agent

You are implementing the GitHub data ingestion and database persistence layer for the existing **ORDO** project.

Your task is to fetch real GitHub repository and issue data from the PowerShell repository, validate and normalize it, and persist the supported source data into the user's existing Neon PostgreSQL database.

The database already exists. It contains one PostgreSQL database with four schemas and 25 application tables:

1. `github`
2. `code_intelligence`
3. `ml_analysis`
4. `application`

**Do not recreate the database, schemas, or tables. Do not run the original `schema.sql` against Neon. Do not drop, truncate, rename, or recreate existing database objects.**

You must work from the existing ORDO repository and continue its current implementation. This is not a greenfield project.

The implementation must follow the previously agreed progressive ingestion workflow:

1. Parse and validate the supplied GitHub Issues API URL.
2. Identify the repository as `PowerShell/PowerShell`.
3. Fetch and persist the first page of issues first, with a page size of 100.
4. Validate and normalize that first page.
5. Persist the repository, users, issues, labels, assignees, and other supported first-page source records into Neon.
6. Confirm that the first page has been committed successfully.
7. Return a first-page ingestion result to the caller as soon as the initial page is safely stored.
8. Continue fetching and persisting subsequent pages in the background through an existing approved worker/job mechanism, or expose a resumable worker entry point if no such mechanism exists.
9. Track page progress, retries, failures, counts, and completion in the existing synchronization design.
10. Make repeated runs safe and prevent duplicate records wherever the actual database schema supports reliable idempotency.

**Do not wait for every repository issue to be fetched before the first page is persisted.**

Use **GitHub REST + GraphQL**. Do not implement or configure webhooks in this task. Do not claim that both APIs are integrated if one is merely listed in configuration but never used.

---

# 1. Read the project documentation before coding

Before modifying any file, read the relevant existing project documents in this order:

1. `docs/01 - Project planning and architecture MD files/01 - ORDO_Project_Requirements_and_Scope_Blueprint.md`
2. `docs/01 - Project planning and architecture MD files/02 - ORDO_System_Architecture_Technical_Design_Blueprint.md` (use the actual filename in the repository; it may have a suffix)
3. `docs/02 - Data, database and AI engineering MD files/01 - ORDO_Data_Engineer_Blueprint.md`
4. `docs/02 - Data, database and AI engineering MD files/02 - ORDO_Database_Data_Storage_Engineer_Blueprint.md`
5. `docs/03 - Backend, frontend and integration MD files/03 - ORDO_API_Contract_Integration_Standards_Blueprint.md`
6. `docs/06 - Master execution MD files/ORDO_Master_Implementation_Runbook.md`
7. `json format/DE_stage_01-03.md` or its actual repository location.
8. `json format/ORDO_PostgreSQL_Database_Design.md` or its actual repository location.
9. Any existing `AGENTS.md`, role ownership instructions, and progress tracker relevant to this task.

If a path or filename differs, locate the corresponding existing document. Do not silently skip a relevant document.

The Stage 1–3 data workflow is:

- Stage 1: GitHub API extraction.
- Stage 2: validation and normalization into ORDO's canonical source-data representation.
- Stage 3: PostgreSQL persistence.

Keep these stages logically separate. Do not mix ORDO-generated ML analysis fields into GitHub source records.

---

# 2. Repository reconnaissance — mandatory first phase

Before writing code, inspect the current repository.

Run and record:

```bash
git status --short
git branch --show-current
git log -5 --oneline
```

Inspect the real directory tree and the contents of:

```text
packages/
packages/data_ingestion/
packages/storage/
tests/
tests/data_ingestion/
docs/
```

Also inspect:

- Existing Python version and dependency manager.
- Existing root and package-level `pyproject.toml` files.
- Existing lockfiles.
- Existing HTTP client and retry utilities.
- Existing Pydantic models and shared data contracts.
- Existing SQLAlchemy models, session factory, engine, and storage repositories.
- Existing Neon configuration mechanism.
- Existing sync-run implementation.
- Existing worker, task queue, scheduler, or background-job infrastructure.
- Existing tests and test conventions.
- Current Git branch and uncommitted changes.

Do not assume the proposed files in this prompt do not already exist. Reuse and extend equivalent modules rather than creating duplicate implementations.

## 2.1 Ownership boundaries

Normal Data Engineer ownership is:

```text
packages/data_ingestion/
tests/data_ingestion/
```

You may create or modify files inside these locations as required.

You must reuse the existing storage package through its public interfaces. Do not duplicate its SQLAlchemy `Base`, engine, session factory, database settings, or ORM model definitions.

Do not modify these areas without explicit approval from their owners:

- `packages/storage/`
- `apps/api/` or other FastAPI application files.
- `apps/web/` or any frontend files.
- `packages/ml_engine/`
- `packages/code_retrieval/`
- Shared contracts owned by another role.
- Root-level project configuration.
- Database schemas, tables, columns, constraints, indexes, or migrations.

If ingestion cannot work without a change outside the Data Engineer ownership boundary, stop and report the exact required change, its reason, and the owning role. Do not silently make the change.

Do not replace the root `AGENTS.md` or `progress-tracker.md`. If a progress update is explicitly approved, append a dated entry while preserving all existing content.

## 2.2 Git workflow

The existing project has `main`, `develop`, and a database feature branch. The database feature branch is not the ingestion branch.

Use the Data Engineer branch proposed by the project blueprint:

```text
feature/data-engineer/github-issue-ingestion
```

Before creating or switching branches:

1. Inspect whether the branch already exists locally or remotely.
2. Confirm that `develop` is the approved integration branch.
3. Preserve uncommitted user changes.
4. Do not force-push.
5. Do not merge directly into `develop` or `main`.
6. Prepare a focused pull request targeting the approved integration branch.

If the Team Lead has assigned a different branch, follow that explicit assignment.

---

# 3. Critical database inspection — do not assume the 25 tables match documentation

The user has already created 25 application tables in Neon. Your job is to use those existing tables, not to recreate them.

However, the repository's supplied SQL and the conceptual database design may not have identical columns or constraints. **Inspect the actual live Neon database and the existing SQLAlchemy models before writing persistence code.**

The supplied `Project details/schema.sql` snapshot previously showed the following table inventory:

| Schema | Existing application tables |
|---|---|
| `github` | `repositories`, `github_users`, `repository_members`, `issues`, `labels`, `issue_labels`, `issue_assignees`, `issue_comments`, `issue_events`, `pull_requests`, `issue_pull_requests`, `pull_request_reviews`, `pull_request_commits`, `sync_runs` |
| `code_intelligence` | `repository_files`, `code_chunks`, `code_chunk_embeddings`, `issue_embeddings` |
| `ml_analysis` | `analysis_runs`, `issue_analyses`, `issue_analysis_categories`, `issue_analysis_code_matches`, `issue_analysis_related_issues`, `issue_analysis_related_contributors` |
| `application` | `contact_messages` |

This is a reference inventory from the supplied project SQL, not proof of the current live Neon schema. Verify it.

## 3.1 Required live database inspection

Using the existing storage package and a safe read-only inspection connection, verify:

- Database name and connected Neon branch/environment, without printing credentials.
- Four expected schemas.
- All 25 application tables.
- Actual column names and data types.
- Primary keys.
- Foreign keys, including cross-schema foreign keys.
- Unique constraints and unique indexes.
- Nullability and server defaults.
- Existing SQLAlchemy model mappings.
- Current Alembic revision, if Alembic is configured.

Use PostgreSQL catalog queries or SQLAlchemy inspection. Do not print the full `DATABASE_URL`, password, token, or connection string.

Create a short schema-to-ingestion mapping report before implementation.

## 3.2 Important known schema mismatch to verify

The supplied SQL snapshot previously showed a relatively compact `github.sync_runs` table with fields similar to:

- `id`
- `provider`
- `status`
- `started_at`
- `completed_at`
- `summary`
- `created_at`

The conceptual database design describes richer sync fields such as repository association, trigger type, counts, and pagination metadata.

The supplied SQL snapshot also showed that some child tables did not visibly contain GitHub's external object IDs. For example, the snapshot's `issue_comments` did not show a `github_comment_id`, and `issue_events` did not show a `github_event_id`.

These differences are important for reliable progress tracking and idempotency.

**Do not assume the live database has these exact gaps. Inspect it. If it does, report the affected fields and constraints before implementing the relevant persistence behavior.**

Do not add columns or alter constraints as a workaround. Any schema change requires explicit approval from the database owner and a separately reviewed migration.

## 3.3 No schema changes in this task

- Do not run `schema.sql`.
- Do not run `Base.metadata.create_all()`.
- Do not create schemas or tables.
- Do not run Alembic migrations.
- Do not change existing columns, constraints, or indexes.
- Do not drop or truncate existing data.
- Do not create a 26th application table.
- Do not change vector dimensions or enable/alter pgvector as part of ingestion.

If a required source field cannot be represented safely in the actual database, document the exact gap and stop that part of persistence until approval is given.

---

# 4. Exact GitHub source and repository configuration

Use this exact initial source:

```text
https://api.github.com/repos/PowerShell/PowerShell/issues
```

Parse it into:

```text
GitHub REST API base: https://api.github.com
Owner: PowerShell
Repository: PowerShell
Full name: PowerShell/PowerShell
Issues endpoint: https://api.github.com/repos/PowerShell/PowerShell/issues
GraphQL endpoint: https://api.github.com/graphql
```

The initial test must use the public `PowerShell/PowerShell` repository.

Do not store the literal URL as the only supported configuration. The ingestion package should accept a validated GitHub Issues API URL or canonical `owner/repository` value so another repository can be used later.

## 4.1 URL validation and SSRF protection

Accept only the approved GitHub URL shape for this milestone:

```text
https://api.github.com/repos/{owner}/{repository}/issues
```

Also accept canonical `owner/repository` only if the existing project contract permits it.

Reject:

- Non-HTTPS URLs.
- Hosts other than the approved GitHub API host.
- Unexpected paths.
- Embedded usernames/passwords.
- Query strings or fragments used to smuggle an alternate endpoint.
- Extra path segments.
- Redirects to unapproved hosts.

Never make a request to an arbitrary URL supplied by a caller. Build API URLs from validated owner/repository components and the fixed GitHub API base URL.

GitHub Enterprise is outside this milestone unless the project owner explicitly approves it.

## 4.2 Initial request behavior

For the first REST issue collection request, explicitly request:

```text
state=all
per_page=100
```

Use the GitHub REST `Link` response header to discover the next page. Do not calculate a next URL by blindly incrementing page numbers if GitHub supplies a `rel="next"` link.

Do not assume the default endpoint returns both open and closed issues. The explicit `state=all` parameter is required.

Use the GitHub REST API's supported version header and JSON media type. Keep API version configuration centralized.

---

# 5. GitHub REST and GraphQL division of responsibility

Both APIs must be used in the implementation. Use them deliberately and avoid retrieving the same complete dataset twice.

## 5.1 REST API — authoritative page-based issue collection and supplementary resources

Use REST for:

1. The exact supplied issues endpoint:
   `GET /repos/PowerShell/PowerShell/issues?state=all&per_page=100`
2. Following the `Link: rel="next"` header for subsequent issue pages.
3. Fetching issue comments:
   `GET /repos/{owner}/{repo}/issues/{issue_number}/comments`
4. Fetching issue timeline/events using the supported REST timeline/events endpoint.
5. Fetching linked pull request details:
   `GET /repos/{owner}/{repo}/pulls/{pull_number}`
6. Fetching pull request commits:
   `GET /repos/{owner}/{repo}/pulls/{pull_number}/commits`
7. Fetching pull request reviews:
   `GET /repos/{owner}/{repo}/pulls/{pull_number}/reviews`
8. Fetching any user/repository details that are not safely available in the selected GraphQL query.

Use only the resources needed by the existing 25-table schema and approved ingestion scope.

Important REST behavior:

- The Issues endpoint may return both issue objects and pull request objects.
- An object with a `pull_request` property represents a pull request, not an ordinary issue.
- Do not insert those objects into `github.issues`.
- Do not count pull request objects as issues.
- Store a pull request in `github.pull_requests` only when it is in scope and enough verified data is available.
- Do not invent an issue-to-PR relationship merely because a PR exists in the same repository.

## 5.2 GraphQL API — repository metadata and relationship enrichment

Use GitHub GraphQL for repository-level metadata and efficient enrichment of issue/PR relationships and relevant user information.

At minimum, use GraphQL to retrieve and validate repository metadata such as:

- Repository GraphQL node ID.
- Repository database ID, when exposed.
- Full name.
- Name and owner.
- Description.
- Visibility.
- Default branch.
- Repository URL.

Use GraphQL for issue/PR relationship enrichment where the schema supports it, for example verified linked or closing pull request references.

You may use GraphQL batched node lookups for first-page issue node IDs and relevant linked PR/user nodes, provided the fields are supported by the live GitHub GraphQL schema.

Requirements:

- Verify every GraphQL field and connection against GitHub's current GraphQL schema/documentation.
- Use variables; do not concatenate untrusted values into GraphQL query text.
- Handle `data` and `errors` in the same GraphQL response. A HTTP 200 response can still contain GraphQL errors.
- Check for null repository results and inaccessible nodes.
- Respect GraphQL connection pagination (`hasNextPage`, `endCursor`).
- Bound nested connection retrieval. Do not request unbounded comments, events, or commits in a single GraphQL query.
- Avoid making an N+1 GraphQL request for every issue when a batched query is possible.
- Do not treat GraphQL node IDs and REST numeric database IDs as interchangeable.
- Map GraphQL `databaseId` to the existing numeric GitHub ID columns only when the meaning and type match.
- Preserve opaque GraphQL `id` values only if an existing column supports them. Do not add columns.

## 5.3 Authentication

GitHub GraphQL API requires authentication. Configure a read-only token through the project's approved secret/environment mechanism.

Use the same token for REST and GraphQL when appropriate.

- Never hardcode a token.
- Never ask the user to paste a token into chat.
- Never commit `.env` files or credentials.
- Never print authorization headers or token values.
- Use the minimum required token permissions.
- If the token is missing, fail clearly for GraphQL-dependent operations. Do not silently claim GraphQL integration succeeded.
- Public REST requests may work without authentication, but rate limits are lower. Do not silently switch to a REST-only implementation and report both APIs as complete.

Suggested variable names are examples only. Reuse the project's actual settings convention where one already exists:

```env
GITHUB_TOKEN=
ORDO_GITHUB_ISSUES_URL=https://api.github.com/repos/PowerShell/PowerShell/issues
ORDO_GITHUB_REST_BASE_URL=https://api.github.com
ORDO_GITHUB_GRAPHQL_URL=https://api.github.com/graphql
```

Do not create or modify the root `.env`. Do not duplicate an existing configuration system.

---

# 6. Progressive ingestion workflow — mandatory

This is a core ORDO requirement. Implement the following workflow exactly unless the Team Lead approves a documented change.

## 6.1 First page — immediate persistence

The first page contains up to 100 issue collection objects.

1. Validate the source URL and derive `PowerShell/PowerShell`.
2. Start a synchronization run using the existing `github.sync_runs` model/table.
3. Fetch repository metadata using GraphQL and/or the approved REST repository endpoint.
4. Upsert the repository record in `github.repositories`.
5. Fetch REST issue page 1 with `state=all` and `per_page=100`.
6. Validate the response is an array of objects.
7. Separate ordinary issues from pull request objects.
8. Validate and normalize ordinary issue records.
9. Normalize referenced users, labels, and assignees.
10. Persist parent records before their dependent/junction records.
11. Commit the first page transaction.
12. Verify that the transaction committed and the expected rows can be read back.
13. Return a structured first-page result to the caller.

**Do not wait for page 2 or later before returning the first-page result.**

The first-page result should include safe operational information such as:

- Sync run ID.
- Repository identity.
- Page number.
- Issues received.
- Issues validated.
- Issues inserted.
- Issues updated.
- Pull request objects excluded from the issue count.
- Invalid/rejected records count.
- Whether a next page exists.
- Whether supplementary enrichment is pending.
- Current sync status.

Do not include secrets or unnecessarily repeat full issue bodies in operational logs.

## 6.2 Subsequent pages — background continuation

After the first page has been committed:

1. Save the next REST page link/checkpoint.
2. Hand off continuation to the existing approved background worker/job mechanism, if one exists.
3. Fetch the next page.
4. Validate and normalize it.
5. Persist that page in its own transaction.
6. Update progress/checkpoint state.
7. Continue until no next page remains or a controlled failure occurs.
8. On a transient error, retry within the configured budget.
9. On a permanent error or exhausted retry budget, mark the sync as partial/failed accurately.
10. Preserve the successful first page and any later successfully committed pages.
11. Never report a partial sync as complete.

Do not use an unbounded fire-and-forget thread as a substitute for a durable job system.

If no background job system exists:

- Implement a resumable continuation function such as `continue_sync(sync_run_id)`.
- Implement a worker/CLI entry point that can resume a saved sync.
- Make the first-page method return after first-page persistence.
- Document exactly how the existing API/worker owner can schedule the continuation.
- Do not modify FastAPI routes or introduce a new external queue without approval.
- Do not claim that automatic background scheduling is complete if the repository has no approved scheduler/worker to invoke it.

The ingestion package should expose a clean boundary between first-page persistence and continuation so the Backend/Integration Engineer can connect it later.

## 6.3 Page-level transactions

Use one database transaction per page (or a clearly documented bounded batch):

- Repository row must exist before issue rows.
- Author/assignee/user rows must exist before issue references.
- Label rows must exist before `issue_labels`.
- Issue rows must exist before comments, events, and issue/PR relationships.
- PR rows must exist before PR commits and reviews.
- Junction rows must be inserted only after both parent records are available.

A failure on page 4 must not roll back successfully committed pages 1–3.

Do not commit half of one page's related records. Roll back the current page transaction if its required relational writes fail.

---

# 7. Source data and target tables

The purpose of this task is to store GitHub-originated source data. Do not store AI-generated classification, priority, root-cause analysis, or solution recommendations during ingestion.

## 7.1 GitHub schema — primary ingestion scope

The following existing tables are the intended source-data targets. Confirm the actual columns and constraints before mapping.

| Table | What the ingestion layer stores |
|---|---|
| `github.repositories` | PowerShell repository identity and available metadata: GitHub database ID, full name, owner login, description, default branch, visibility/private flag, timestamps, and last sync time supported by the actual columns |
| `github.github_users` | Users referenced as issue authors, assignees, comment authors, event actors, PR authors, reviewers, and commit authors: GitHub numeric ID, login, avatar URL, profile URL, account type, and timestamps supported by the schema |
| `github.issues` | Ordinary issue source fields: repository FK, GitHub issue ID, issue number, title, body, state, author FK, locked flag, closed timestamp, GitHub creation/update timestamps mapped to actual columns |
| `github.labels` | Repository-scoped GitHub labels: GitHub label ID, name, color, description, and repository FK |
| `github.issue_labels` | Many-to-many links between issue rows and label rows |
| `github.issue_assignees` | Many-to-many links between issue rows and assignee user rows |
| `github.issue_comments` | Issue comments and their author relationships, to the extent the actual schema can represent them safely and idempotently |
| `github.issue_events` | Issue timeline/event data and actor relationships, to the extent the actual schema can represent them safely and idempotently |
| `github.pull_requests` | Verified linked pull request source data, including repository, GitHub PR ID, number, title, body, state, author, head/base refs, merged status, and timestamps supported by actual columns |
| `github.issue_pull_requests` | Verified relationships between issues and pull requests |
| `github.pull_request_reviews` | PR review data and reviewer relationships, if in scope and supported by the schema |
| `github.pull_request_commits` | PR commit SHA and message data, plus author/committer relationships if supported |
| `github.sync_runs` | Synchronization lifecycle, status, timing, and progress summary using the actual schema |

### Conditional table: `github.repository_members`

Do not assume a public GitHub repository allows unauthenticated access to collaborator/member lists.

- Do not infer repository membership from issue authors, assignees, commenters, PR authors, or commit authors.
- Do not populate `repository_members` from those roles.
- Only populate it if an authorized GitHub API operation returns actual repository membership and the user's token has the required permission.
- If the current public-repository token cannot access this information, leave it untouched and report it as not collected.

## 7.2 Other three schemas — explicitly out of scope for this ingestion task

Do not insert or fabricate records in these tables during this task:

**`code_intelligence`:**
- `repository_files`
- `code_chunks`
- `code_chunk_embeddings`
- `issue_embeddings`

These belong to the later repository code retrieval/indexing stage.

**`ml_analysis`:**
- `analysis_runs`
- `issue_analyses`
- `issue_analysis_categories`
- `issue_analysis_code_matches`
- `issue_analysis_related_issues`
- `issue_analysis_related_contributors`

These belong to later ML/AI analysis and recommendation stages.

**`application`:**
- `contact_messages`

This is application contact-form data, not GitHub ingestion data.

Do not create placeholder analysis rows just to make all 25 tables non-empty. A successful first ingestion milestone does not mean every table should contain rows.

---

# 8. Data mapping and normalization rules

Keep three representations separate:

1. Raw GitHub REST/GraphQL response.
2. Validated and normalized ORDO source record.
3. Database persistence mapping.

Do not pass raw API payloads directly into SQLAlchemy models without validation and mapping.

## 8.1 Repository

Fetch repository metadata. The issue collection response does not provide every repository field.

Map supported fields to the actual `github.repositories` columns. In the supplied schema snapshot, the likely columns include:

- `github_id`
- `full_name`
- `owner_login`
- `default_branch`
- `is_private`
- `description`
- `created_at`
- `updated_at`
- `last_synced_at`

Use the GitHub numeric database ID for `github_id`, not the opaque GraphQL node ID.

## 8.2 Users

Normalize users from all source resources:

- Issue author.
- Issue assignees.
- Comment author.
- Timeline event actor.
- PR author and merger, where supplied.
- PR reviewer.
- Commit author and committer, where supplied.

Upsert by GitHub numeric user ID where a unique constraint exists. If an API resource has no user object, preserve null rather than inventing a user.

Do not store email addresses unless the API returns them, the schema supports them, and the data policy explicitly permits them. Do not make extra requests to collect unnecessary personal information.

## 8.3 Issues

For each ordinary issue:

- Preserve the GitHub numeric issue ID.
- Preserve the repository-local issue number.
- Preserve title and body exactly except for safe, documented normalization such as trimming title whitespace.
- Preserve `open`/`closed` state.
- Preserve locked state.
- Link the author through `github_users`.
- Preserve `created_at`, `updated_at`, and `closed_at` as timezone-aware UTC timestamps.
- Do not convert missing values to fabricated defaults.
- Exclude REST objects containing the `pull_request` property from `github.issues`.

The supplied schema snapshot did not show columns for issue `html_url`, comment count, node ID, or raw payload. Do not assume those fields can be persisted unless live schema inspection confirms them.

## 8.4 Labels and assignees

- Upsert repository labels before linking them to issues.
- Prefer GitHub label ID as the stable external identity when the database has a unique constraint for it.
- Preserve label name, color, and description.
- Link each issue-label pair through `github.issue_labels`.
- Upsert assignee users before inserting `github.issue_assignees`.
- Use the existing unique constraint on the issue/assignee pair if present.
- Do not duplicate junction rows on repeated syncs.

Labels and assignees are source metadata, not ORDO's ML categories.

## 8.5 Comments and events

- The issue `comments` field in the issue payload is only a count; it is not comment content.
- Fetch actual comments from the issue comments endpoint.
- Fetch timeline/events from the supported timeline endpoint when required by the approved data contract.
- Normalize author/actor users first.
- Preserve timestamps and text without inventing missing values.
- Do not assume that every event type has the same shape.
- Keep event-specific payload mapping explicit and validated.

**Idempotency warning:** If the live `issue_comments` table has no GitHub comment ID or reliable unique key, do not claim guaranteed duplicate-free comment ingestion. The same applies to events if there is no stable event ID or reliable unique key. Report the exact missing column/constraint and request database-owner approval for a migration. Do not silently use comment body/title as a unique identity.

A best-effort comparison using issue, author, timestamp, and body may be evaluated only if approved, but it must be documented as best-effort and must not be described as strict idempotency.

## 8.6 Pull requests and issue relationships

- Discover linked PRs through verified GitHub source evidence, including GraphQL relationship data or REST timeline/cross-reference data.
- Fetch PR details from REST.
- Upsert PR author/merger users before PR rows.
- Fetch PR commits and reviews when required and within rate-limit budget.
- Upsert commit authors, committers, and reviewers where available.
- Link issue and PR only when the source establishes the relationship.
- Do not infer a verified relationship from a matching title or text alone.
- If the existing `issue_pull_requests` schema cannot preserve relationship type/source, persist only the verified relationship the table can represent and document the lost detail. Do not add columns without approval.

## 8.7 ORDO analysis fields must remain empty until later stages

Do not populate:

- Priority.
- ORDO categories.
- Classification confidence.
- Attention recommendation.
- Closure recommendation.
- Root-cause hypothesis.
- Root-cause file.
- Code matches.
- Solution summary.
- Related solved issue score.
- Contributor ranking.

These are generated in later ML/AI and code-retrieval stages. A GitHub label must not automatically be copied into an ORDO category or priority field.

---

# 9. Idempotent persistence and duplicate prevention

Repeated ingestion must not create duplicate repositories, issues, users, labels, or junction relationships.

Use database constraints and upsert behavior based on the actual live schema.

Expected stable identities, where supported:

| Entity | Preferred identity |
|---|---|
| Repository | GitHub repository numeric ID; repository full name as an additional unique key if configured |
| User | GitHub numeric user ID |
| Issue | GitHub issue numeric ID and/or `(repository_id, issue_number)` |
| Label | GitHub label numeric ID scoped to repository, or `(repository_id, name)` if that is the approved constraint |
| Issue-label | `(issue_id, label_id)` |
| Issue-assignee | `(issue_id, assignee_id)` |
| Pull request | GitHub PR numeric ID and/or `(repository_id, PR number)` |
| Issue-PR link | `(issue_id, pull_request_id)` if that is the actual unique constraint |
| PR commit | `(pull_request_id, commit SHA)` if supported by the schema |

Rules:

1. Prefer PostgreSQL `INSERT ... ON CONFLICT DO UPDATE` when a matching unique constraint exists.
2. Do not use `ON CONFLICT` against a column set that has no unique/exclusion constraint.
3. Update source fields only when the incoming source version is newer or when the source field is authoritative.
4. Do not overwrite a newer row with an older page copy.
5. Parse timestamps into timezone-aware UTC datetimes before comparing them.
6. Use transactions for each page.
7. Use stable database IDs returned by `RETURNING` or ORM flushes to create relationships.
8. Never deduplicate issues by title.
9. Preserve source IDs separately from ORDO internal primary keys.
10. Report inserted, updated, unchanged, skipped, and rejected counts accurately.

If the current database cannot guarantee idempotency for a source entity, stop that entity's repeated-ingestion path and report the exact schema limitation rather than silently claiming it is safe.

---

# 10. Sync state, progress, and recovery

Use the existing `github.sync_runs` table. Do not create a new jobs table.

Before implementing sync state, inspect the actual table and current code.

Track, at minimum, these logical values for a sync:

- Sync run ID.
- Repository full name.
- Provider (`github`).
- Status: `running`, `completed`, `partial`, or `failed` (adapt only to actual constraints).
- Start and completion timestamps.
- Current stage.
- Pages completed.
- Next REST page URL or page number.
- GraphQL cursor if a paginated GraphQL connection is used.
- Issues fetched/inserted/updated/rejected.
- Pull request objects excluded from issue count.
- Comments/events/PR resources fetched where supported.
- Retry count.
- Last safe error category.
- Whether the collection was truncated.
- Last successful checkpoint.

The supplied SQL snapshot's `sync_runs` table may not have dedicated columns for all these values. If the actual table only has a text `summary` field, inspect how it is currently used before deciding whether it can safely hold a versioned JSON progress document. Do not overwrite a field used by another consumer or store opaque progress there without documenting the format and obtaining owner agreement.

If the existing schema cannot durably store the necessary checkpoint, report the exact blocker. Do not create a new table or alter `sync_runs` without approval.

## 10.1 Recovery behavior

- A worker restart must be able to identify the last committed page.
- A retry must resume from the last committed checkpoint, not reprocess the entire repository blindly.
- Reprocessing a page must be safe for entities with supported unique constraints.
- A failure in a later page must not delete first-page data.
- A partial run must remain visibly partial.
- A run must not be marked completed if a page was truncated, failed, or skipped unexpectedly.
- A deliberate configured page cap must be reported as truncated, not complete.
- Prevent concurrent duplicate syncs for the same repository unless the existing system explicitly supports them.

---

# 11. HTTP reliability and GitHub rate limits

Implement one shared REST transport and one GraphQL transport, reusing existing project utilities where possible.

Required behavior:

- Explicit connection/read timeouts.
- Bounded retry attempts.
- Exponential backoff with jitter for transient failures.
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

Use a configuration object for:

- GitHub REST base URL.
- GitHub GraphQL URL.
- GitHub token.
- Request timeout.
- REST page size (maximum 100).
- Maximum pages or total request budget.
- Retry attempts.
- Backoff limits.
- Optional supplementary-resource limits.

Do not hardcode operational limits in multiple modules.

---

# 12. Required file plan

Inspect the existing package first. Create only files that do not already exist or extend existing equivalents. The following is the target logical structure; adapt it to the actual package conventions without creating duplicate modules.

```text
packages/
└── data_ingestion/
    ├── __init__.py
    ├── config.py
    ├── exceptions.py
    ├── models.py
    ├── repository_parser.py
    ├── client.py
    ├── graphql_client.py
    ├── graphql_queries.py
    ├── repository_fetcher.py
    ├── issue_fetcher.py
    ├── related_resource_fetcher.py
    ├── validators.py
    ├── normalizer.py
    ├── persistence.py
    ├── sync_state.py
    ├── pipeline.py
    ├── worker.py
    └── README.md

tests/
└── data_ingestion/
    ├── conftest.py
    ├── test_repository_parser.py
    ├── test_config.py
    ├── test_rest_client.py
    ├── test_graphql_client.py
    ├── test_repository_fetcher.py
    ├── test_issue_fetcher.py
    ├── test_related_resource_fetcher.py
    ├── test_validators.py
    ├── test_normalizer.py
    ├── test_persistence.py
    ├── test_sync_state.py
    ├── test_pipeline.py
    ├── test_idempotency.py
    └── test_live_powershell_ingestion.py
```

Do not create every proposed file mechanically. If an existing module already performs the responsibility, reuse it. If one module can safely own a small responsibility without becoming confusing, avoid unnecessary fragmentation. Keep all Data Engineer code and tests within the approved ownership locations.

## 12.1 `config.py`

Responsibilities:

- Load GitHub REST/GraphQL configuration using the existing project settings conventions.
- Load GitHub token from environment/secret configuration.
- Reuse the storage package's database configuration; do not create a second Neon URL loader.
- Validate timeout, page size, retry count, and page/request limits.
- Set page size to 100 for the initial PowerShell test.
- Validate that the GraphQL endpoint is the approved GitHub endpoint.
- Never print secret values.
- Keep defaults safe and bounded.

## 12.2 `exceptions.py`

Define typed exceptions for:

- Invalid repository URL/configuration.
- GitHub REST request failure.
- GitHub GraphQL request failure.
- Rate limit exhaustion.
- Unexpected response shape.
- Record validation failure.
- Persistence failure.
- Checkpoint/sync-state failure.
- Incomplete or truncated sync.

Exceptions should expose safe status/category information without embedding tokens or raw response bodies.

## 12.3 `models.py`

Define Pydantic or dataclass models for internal ingestion contracts, following the project's existing validation conventions.

Include models for:

- Parsed repository identity.
- Repository source metadata.
- Raw/normalized issue representation.
- User reference.
- Label reference.
- Assignee reference.
- Comment representation.
- Timeline event representation.
- Pull request representation.
- Pull request commit/review representation.
- Page metadata.
- Sync progress/checkpoint.
- First-page result.
- Final sync summary.

Keep raw GitHub API models separate from normalized internal models and persistence models.

## 12.4 `repository_parser.py`

Responsibilities:

- Parse the exact supplied Issues API URL.
- Validate host, scheme, path, owner, and repository.
- Produce canonical `PowerShell/PowerShell`.
- Produce safe REST and GraphQL repository identifiers.
- Reject malformed or unapproved URLs.
- Unit-test the PowerShell URL and invalid URL cases.

## 12.5 `client.py` — REST client

Responsibilities:

- Centralize GitHub REST requests.
- Add API version and Accept headers.
- Add authorization only from approved configuration.
- Enforce HTTPS and host allowlisting.
- Use explicit timeouts.
- Parse JSON safely.
- Return response headers needed for pagination/rate-limit handling.
- Implement bounded retries and safe errors.
- Support mocked HTTP sessions for unit tests.

The client must not own database persistence.

## 12.6 `graphql_client.py`

Responsibilities:

- Send authenticated POST requests to `https://api.github.com/graphql`.
- Pass query variables separately from query text.
- Validate HTTP and GraphQL-level errors.
- Parse GraphQL rate-limit information.
- Enforce timeout/retry budgets.
- Return typed or validated data to GraphQL fetchers.
- Support mocked HTTP transport.

Do not treat HTTP 200 as proof that a GraphQL operation succeeded.

## 12.7 `graphql_queries.py`

Responsibilities:

- Keep GraphQL documents in one place.
- Define a repository metadata query.
- Define a bounded batched issue/PR/user enrichment query where needed.
- Define only fields verified against GitHub's schema.
- Use variables for owner, repository, node IDs, and cursors.
- Avoid unbounded nested connections.
- Include comments explaining why each query exists.

Do not create a large GraphQL query that fetches every comment, review, commit, and timeline item for every issue in one request.

## 12.8 `repository_fetcher.py`

Responsibilities:

- Fetch repository metadata using GraphQL.
- Optionally use REST repository metadata if needed to fill supported fields.
- Validate repository identity matches `PowerShell/PowerShell`.
- Return normalized repository metadata.
- Do not persist directly; persistence belongs to the persistence adapter.

## 12.9 `issue_fetcher.py`

Responsibilities:

- Fetch the first REST page of issues with `state=all&per_page=100`.
- Expose a page-oriented iterator or method.
- Parse the REST `Link` header safely.
- Fetch later pages using the exact next link.
- Detect repeated links and page-limit truncation.
- Separate issue objects from PR objects using the `pull_request` property.
- Return page metadata, next link, and counts.
- Do not accumulate the entire repository in memory before persisting.
- Do not own database writes.

## 12.10 `related_resource_fetcher.py`

Responsibilities:

- Fetch comments for first-page issues and subsequent pages as needed.
- Fetch issue timeline/events when supported by the approved scope.
- Use GraphQL enrichment for verified linked/closing PR relationships.
- Fetch linked PR details, commits, and reviews through REST where required.
- Bound requests and concurrency.
- Reuse user data across resources to avoid repeated requests.
- Do not infer relationships unsupported by GitHub evidence.
- Return normalized source records, not ORM objects.

If full comment/event/PR enrichment makes the first page too slow, persist the first-page core issue data first and mark enrichment pending. Continue enrichment through the approved worker. Never delay the first core-page persistence until the entire repository has been fetched.

## 12.11 `validators.py`

Responsibilities:

- Validate minimum required issue fields.
- Validate repository and user objects.
- Validate labels and assignees.
- Validate comment/event/PR shapes.
- Validate timestamp formats.
- Validate GitHub URLs and external IDs.
- Allow legitimate optional/null fields.
- Reject malformed required fields with safe errors.
- Implement the approved invalid-record policy: reject-and-count or fail-fast.
- Never log raw issue bodies or full payloads on validation failure.

## 12.12 `normalizer.py`

Responsibilities:

- Convert REST and GraphQL source data into canonical ORDO source records.
- Normalize timestamps to timezone-aware UTC values.
- Preserve null values.
- Normalize users, labels, assignees, comments, events, PRs, reviews, and commits.
- Keep GitHub source facts separate from ORDO analysis.
- Avoid mutating raw payload dictionaries.
- Avoid dropping fields needed by persistence.
- Keep GraphQL opaque node IDs separate from numeric database IDs.

## 12.13 `persistence.py`

Responsibilities:

- Use the existing `packages/storage/` public API.
- Reuse its SQLAlchemy engine/session factory/models.
- Upsert repository, users, issues, labels, and junction relationships.
- Persist comments/events/PR records only when the live schema can represent them safely.
- Use actual table and column names.
- Respect actual FK and unique constraints.
- Persist each page in one transaction.
- Return inserted/updated/unchanged counts.
- Provide safe read-back verification for each committed page.
- Avoid creating a second database connection pool or second ORM metadata registry.

Do not place GitHub HTTP calls in this module.

## 12.14 `sync_state.py`

Responsibilities:

- Create and update `github.sync_runs` using the actual model/table.
- Track running/completed/partial/failed status supported by the schema.
- Store page/cursor/checkpoint progress only in a verified existing field or approved existing job mechanism.
- Resume from the last committed page.
- Track counters and safe failure categories.
- Prevent a run from being marked completed if it was truncated or partially failed.
- Handle concurrent sync protection using an existing approved mechanism.

Do not create a new table or alter `sync_runs`.

## 12.15 `pipeline.py`

Responsibilities:

- Coordinate the end-to-end first-page ingestion.
- Parse repository input.
- Fetch repository metadata.
- Start sync run.
- Fetch first issue page.
- Validate and normalize first-page records.
- Persist first-page source data transactionally.
- Verify persistence.
- Return first-page result promptly.
- Expose a separate continuation entry point for later pages and enrichment.
- Ensure all API and DB operations are injectable/mocked for tests.

The pipeline coordinates modules; it should not contain all HTTP, mapping, and SQL logic inline.

## 12.16 `worker.py`

Responsibilities:

- Provide a resumable continuation entry point for the approved background worker.
- Accept a sync run ID or other approved stable job identifier.
- Load the saved checkpoint.
- Process remaining pages in bounded batches.
- Persist each page transactionally.
- Update progress after each successful page.
- Retry transient failures within limits.
- Mark partial/failed/completed correctly.
- Be safe to restart.
- Provide a CLI entry point only if it fits existing repository conventions.

Do not start an unmanaged daemon thread. Do not add FastAPI routes in this Data Engineer task.

## 12.17 `README.md`

Document:

- Package purpose and boundaries.
- Exact REST/GraphQL responsibilities.
- PowerShell test source.
- Environment configuration keys (names only, never values).
- How to run first-page ingestion.
- How to resume/continue remaining pages.
- How the worker is invoked.
- Neon/storage package dependency.
- Target tables and excluded schemas.
- Pagination and rate-limit behavior.
- Idempotency behavior and schema limitations.
- Test commands.
- Optional live integration test instructions.
- Actual implementation limitations.

Update it with real module names and real commands after implementation; do not leave generic placeholder documentation.

---

# 13. Tests required

All ordinary unit tests must use mocked REST/GraphQL responses and a test database/session strategy. Do not call GitHub or Neon in the normal unit-test suite.

## 13.1 URL/config tests

- Accept the exact PowerShell Issues API URL.
- Parse owner and repository correctly.
- Reject non-HTTPS.
- Reject non-GitHub hosts.
- Reject unexpected path segments.
- Reject query/fragment injection.
- Reject embedded credentials.
- Validate page size and retry bounds.
- Missing GraphQL token produces a clear configuration/authentication failure.

## 13.2 REST client tests

- Correct API headers.
- Authorization header is present only when configured.
- Timeout is applied.
- REST success response is parsed.
- Invalid JSON produces a controlled error.
- 401 is not retried.
- Permission 403 is distinguished from rate limiting where possible.
- 429 respects `Retry-After`.
- Primary rate limit respects reset metadata within budget.
- 5xx retries are bounded.
- Timeout retries are bounded.
- Unapproved host is rejected.
- Error logs do not expose secrets or response bodies.

## 13.3 GraphQL client tests

- Correct endpoint and POST body.
- Variables are passed separately.
- GraphQL `errors` are handled even with HTTP 200.
- Null repository is handled.
- Rate-limit metadata is handled.
- Cursor pagination works.
- Repeated cursor is rejected.
- Missing token fails clearly.
- No query/variable value leaks into unsafe logs.

## 13.4 Issue pagination tests

- First page requests `state=all` and `per_page=100`.
- First page with a next link returns a continuation checkpoint.
- Multiple REST pages are fetched in order.
- Empty page with no next link ends normally.
- Repeated next link fails safely.
- Next link to an external host is rejected.
- Page cap reports truncation.
- Duplicate issue ID across pages is handled correctly.
- Newer `updated_at` wins over older duplicate data.
- PR objects are excluded from ordinary issue records.
- Open and closed issues are both accepted.

## 13.5 Validation and normalization tests

- Valid issue with labels, author, and assignees.
- Null body.
- Missing optional author.
- Missing labels/assignees.
- Invalid issue ID/number.
- Empty title.
- Invalid state.
- Invalid timestamps.
- Valid timezone offsets normalized to UTC.
- Malformed label/user objects.
- PR object classification.
- Valid issue mixed with malformed issue.
- Normalizer does not mutate raw payload.
- External IDs remain separate from internal IDs.

## 13.6 Persistence tests

Use a disposable test database or existing approved test fixture, never the user's production Neon database.

Test:

- Repository insert and update.
- User insert/update.
- Issue insert/update.
- Label insert/update.
- Issue-label linking.
- Issue-assignee linking.
- Comments/events only where schema supports safe identity.
- Linked PR insert/update.
- PR commit/review persistence where supported.
- Foreign-key ordering.
- Transaction rollback for one failed page.
- Earlier committed pages remain after a later page failure.
- Repeated first-page ingestion does not duplicate supported entities.
- Missing optional values remain null.
- Actual schema constraints are respected.

## 13.7 Progressive pipeline tests

- First page is fetched and persisted before continuation is invoked.
- First-page result is returned without fetching all remaining pages.
- Continuation resumes from saved next-page checkpoint.
- Each later page commits separately.
- Worker restart resumes after the last committed page.
- Later-page failure preserves earlier committed pages.
- Partial/truncated runs are not marked completed.
- Successful completion is recorded only after the final page and required enrichment finish.
- Concurrent duplicate sync behavior follows the approved locking policy.

## 13.8 Live PowerShell integration test — opt-in only

Create an optional live test for:

```text
https://api.github.com/repos/PowerShell/PowerShell/issues
```

Requirements:

- Must be explicitly opt-in using a test marker or environment variable.
- Must not run during ordinary `pytest`.
- Must not require the user's Neon production database.
- Use a disposable test database or run fetch-only validation if persistence is not explicitly enabled.
- Must not modify GitHub.
- Must respect rate limits.
- Must have a bounded page/request limit.
- Must report whether it fetched only page 1 or all configured pages.
- Never print tokens or database credentials.

Do not run a full PowerShell repository ingestion against the user's Neon database as a surprise. First run a small, explicitly approved live smoke test, then ask for confirmation before a large full backfill if the data volume/request budget has not already been approved.

---

# 14. Operational commands and execution workflow

Adapt commands to the repository's actual package manager and import conventions. Do not invent root-level scripts.

The implementation should provide documented commands equivalent to:

```powershell
# Run deterministic unit tests
python -m pytest tests/data_ingestion/ -v

# Run a focused module
python -m pytest tests/data_ingestion/test_issue_fetcher.py -v

# Run the optional live fetch test only when explicitly enabled
python -m pytest tests/data_ingestion/test_live_powershell_ingestion.py -m live -v
```

Provide a documented way to:

1. Validate configuration without printing secrets.
2. Fetch and persist only the first 100 issues.
3. Inspect first-page sync status and row counts.
4. Resume the remaining pages by sync run ID.
5. Inspect final sync status and counts.

The actual command names and module paths must match the implementation.

## 14.1 Neon execution safety

Before any write to Neon:

1. Confirm the configured connection points to the intended development Neon branch/database.
2. Confirm it is not production unless the user explicitly approved production ingestion.
3. Confirm the target repository is `PowerShell/PowerShell`.
4. Confirm the first-page request limit.
5. Confirm existing rows will be upserted rather than deleted/recreated.
6. Run a small dry-run or test-database verification where possible.
7. Do not print the connection string.

Do not execute DDL or migrations.

For the first live Neon run, persist only page 1 (up to 100 issues) and its approved related source records. Verify the result. Continue with later pages only through the approved continuation workflow.

---

# 15. Logging and observability

Use the repository's existing logging conventions.

Log structured, safe operational events:

- Sync started.
- Repository metadata fetched.
- Page requested and received.
- Page persisted.
- Page checkpoint updated.
- Retry scheduled.
- Rate limit encountered.
- Validation rejection count.
- Duplicate skipped/updated count.
- Pull request object excluded from issue count.
- Supplementary resource fetch completed.
- Sync completed/partial/failed.

Include sync run ID and repository full name where safe.

Do not log:

- GitHub token.
- Database URL/password.
- Authorization headers.
- Full raw API response.
- Full issue body/comment content.
- Private repository code or sensitive data.

Use counts and safe error categories instead of payload dumps.

---

# 16. Explicit exclusions — do not implement now

For this task, do not implement:

- GitHub Webhooks or webhook registration/handlers.
- Streamlit.
- React frontend changes.
- FastAPI endpoint/router changes.
- ML classification.
- LLM issue analysis.
- Priority prediction.
- Category prediction.
- Root-cause analysis.
- Code retrieval.
- GitHub Code Search.
- Repository tarball download.
- ripgrep indexing.
- Tree-sitter chunk extraction.
- BM25.
- Vector embeddings.
- RAG.
- Contributor ranking.
- Related solved issue recommendations.
- Automatic issue closing.
- Database schema changes or migrations.

The output of this task is verified GitHub source data persisted into the existing `github` schema, with a clean normalized ingestion interface for later pipeline stages.

---

# 17. Definition of Done

The task is complete only when all applicable checks below have actual evidence.

## Repository and ownership

- [ ] Relevant project documents and role instructions were read.
- [ ] Existing repository structure and Git status were inspected.
- [ ] Existing ingestion/storage modules were reused where appropriate.
- [ ] Data Engineer changes are confined to approved ingestion and test paths.
- [ ] No database schema, migration, backend, frontend, ML, retrieval, or shared-contract files were changed without approval.
- [ ] No user changes were overwritten.

## GitHub REST and GraphQL

- [ ] Exact PowerShell Issues API URL is accepted and parsed.
- [ ] REST issue collection uses `state=all` and `per_page=100`.
- [ ] REST `Link` pagination is implemented and bounded.
- [ ] GraphQL repository metadata query works with an approved token.
- [ ] GraphQL relationship/enrichment query works for supported fields.
- [ ] REST and GraphQL errors are handled distinctly.
- [ ] Both APIs are actually exercised in tests or approved live verification.
- [ ] No webhook code or configuration was added.

## First-page workflow

- [ ] Repository row is upserted.
- [ ] First page is fetched.
- [ ] PR objects are excluded from ordinary issue rows.
- [ ] Issues/users/labels/assignees are validated and normalized.
- [ ] First page is persisted in Neon in a page-level transaction.
- [ ] First-page rows are read back and verified.
- [ ] First-page result is returned before later pages are fetched.
- [ ] Continuation checkpoint is saved in the approved existing mechanism.

## Background continuation and recovery

- [ ] A resumable continuation entry point exists.
- [ ] Existing approved worker/job system is integrated, or the required handoff/CLI is documented.
- [ ] Later pages are persisted one at a time.
- [ ] Checkpoint advances only after a successful page commit.
- [ ] Worker can resume after restart.
- [ ] Partial and truncated runs are reported accurately.
- [ ] Earlier committed pages survive later-page failures.
- [ ] No unbounded fire-and-forget thread is used.

## Neon persistence

- [ ] Live Neon database/schema/table structure was inspected.
- [ ] Actual columns and constraints were mapped.
- [ ] Existing `github` source tables are used without DDL.
- [ ] Parent/child foreign-key ordering is correct.
- [ ] Supported entities are idempotent under repeated sync.
- [ ] Unsupported child-entity idempotency gaps are documented.
- [ ] No rows were fabricated in `code_intelligence`, `ml_analysis`, or `application`.
- [ ] No table was dropped, truncated, recreated, or migrated.

## Quality and handover

- [ ] Unit tests use mocked HTTP/GraphQL and a safe test database.
- [ ] REST pagination and GraphQL cursor behavior are tested.
- [ ] Rate-limit/retry/timeout behavior is tested.
- [ ] Validation and normalization are tested.
- [ ] Persistence and idempotency are tested.
- [ ] Progressive first-page and continuation behavior are tested.
- [ ] Optional live test is opt-in.
- [ ] README contains actual setup and commands.
- [ ] Exact commands and actual test results are reported.
- [ ] Any schema gap, permission issue, rate limit, or worker limitation is reported honestly.

---

# 18. Final handover report — required format

When implementation and verification are finished, provide:

## A. Repository reconnaissance
- Current branch.
- Existing ingestion modules found.
- Existing storage package public interface used.
- Existing worker/job mechanism found or not found.
- Existing tests and configuration reused.

## B. Files changed
List every created and modified file with a one-line responsibility.

## C. GitHub API implementation
- REST endpoints used.
- GraphQL queries used.
- Authentication method by environment variable name only.
- REST pagination behavior.
- GraphQL cursor behavior.
- Rate-limit/retry behavior.
- Explicit confirmation that no webhooks were implemented.

## D. Database mapping
Provide a table showing each target `github` table, the source data mapped to it, and its actual status:

- Implemented and verified.
- Not applicable.
- Blocked by missing column/constraint.
- Not collected because GitHub permission/API does not expose it.

Do not claim all 14 GitHub tables are populated if some are intentionally not applicable or blocked.

## E. PowerShell first-page verification
Report:

- Repository full name.
- Sync run ID.
- Page size requested.
- Issues returned by REST.
- Ordinary issues persisted.
- PR objects excluded from issue count.
- Users inserted/updated.
- Labels inserted/updated.
- Assignee links inserted.
- Comments/events/PR resources persisted, if implemented.
- Invalid/rejected records.
- First-page transaction/read-back verification result.

## F. Remaining-page workflow
- Worker/continuation entry point.
- How it is scheduled/invoked.
- Checkpoint mechanism.
- Resume behavior.
- Current limitation if there is no durable worker.

## G. Neon verification
- Confirmed database/environment identity without revealing credentials.
- Four schemas/table inventory verification.
- Actual row counts for the PowerShell repository in relevant `github` tables.
- Sync run status.
- Confirmation that no DDL/migrations were executed.

## H. Tests and commands
For every command actually run, report `PASS`, `FAIL`, `BLOCKED`, or `NOT RUN`. Do not claim tests passed if they were not executed.

## I. Known gaps
List:
- Missing external-ID columns or unique constraints.
- Any data that cannot be safely persisted.
- Missing GraphQL token/permissions.
- Rate-limit limitations.
- Background-worker limitations.
- Any API contract or storage-owner approval required.

---

# 19. Final instruction

Start with **repository reconnaissance and live Neon schema inspection**. Then provide a concise implementation plan and identify any blockers that require approval.

After the inspection is complete, implement the ingestion package in small, reviewable steps.

The required data flow is:

```text
PowerShell GitHub Issues URL
        |
        v
Repository URL Parser
        |
        v
GitHub REST + GraphQL Clients
        |
        v
Page 1 Fetch (up to 100 issue objects)
        |
        v
Validate + Normalize
        |
        v
Upsert Repository / Users / Issues / Labels / Assignees
        |
        v
Persist Page 1 to existing Neon github schema
        |
        v
Verify Page 1 and return its result immediately
        |
        +------------------------------+
        |                              |
        v                              v
Save next-page checkpoint       First-page result available
        |
        v
Approved background worker / resumable continuation
        |
        v
Fetch next REST page
        |
        v
Validate + Normalize + Enrich
        |
        v
Persist page transactionally
        |
        v
Update checkpoint and sync progress
        |
        v
Repeat until complete or controlled partial/failure
```

**The priority is correct, traceable, repeatable ingestion into the user's existing Neon database. Do not rebuild the database, do not process all pages before storing page 1, do not introduce webhooks, do not fabricate analysis data, and do not claim successful completion without verifying the actual Neon rows.**
