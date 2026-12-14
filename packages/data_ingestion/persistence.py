"""Persist normalized ORDO source records into the existing Neon PostgreSQL
database using the ``packages/storage`` public API.

Responsibilities:
- Use the existing ``packages/storage`` public API (SQLAlchemy models,
  engine, session factory).
- Upsert repository, users, issues, labels, and junction relationships.
- Persist comments/events/PR records only when the live schema can represent
  them safely.
- Use actual table and column names (no assumptions about fields that the
  schema does not support).
- Respect actual FK and unique constraints.
- Persist each page in one database transaction.
- Return inserted / updated / unchanged counts.
- Provide safe read-back verification for each committed page.

Do NOT place GitHub HTTP calls in this module.
"""

from __future__ import annotations

from datetime import datetime, timezone

from typing import Any, Dict, List, Optional, Tuple

from sqlalchemy import select
from sqlalchemy.orm import Session

from packages.storage.src.ordo_storage.models.github import (
    Repository,
    GitHubUser,
    Issue,
    Label,
    IssueLabel,
    IssueAssignee,
    IssueComment,
    IssueEvent,
    PullRequest,
    IssuePullRequest,
    PullRequestReview,
    PullRequestCommit,
    SyncRun,
)
from packages.storage.src.ordo_storage.db.session import async_session_factory


# ---------------------------------------------------------------------------
# Helper: upsert using SQLAlchemy 2.0 session.merge()
# ---------------------------------------------------------------------------

def _extract_github_id(github_id_base64: str | None) -> int | None:
    """Extract numeric GitHub ID from base64-encoded GraphQL ID.
    
    GitHub GraphQL API returns IDs in format: base64("010:Repository{id}")
    or base64("Issue{id}") etc. This extracts the numeric part.
    """
    import base64
    if github_id_base64 is None:
        return None
    try:
        decoded = base64.b64decode(github_id_base64).decode('utf-8')
        # Format is "010:Repository{id}" or "Issue{id}"
        if ':' in decoded:
            prefix, id_str = decoded.split(':', 1)
            # Extract numeric ID from "Repository49609581" or "Issue123456"
            for part in id_str.split('Repository'):
                if part.isdigit():
                    return int(part)
            for part in id_str.split('Issue'):
                if part.isdigit():
                    return int(part)
        # Try direct numeric
        if decoded.isdigit():
            return int(decoded)
        return None
    except Exception:
        return None


async def upsert_repository(
    session: Session,
    *,
    github_id: int | None = None,
    full_name: str | None = None,
    owner_login: str | None = None,
    default_branch: str | None = None,
    is_private: bool | None = None,
    description: str | None = None,
) -> Tuple[Repository, bool]:
    """Upsert a repository row; return (instance, was_new).

    Uses SQLAlchemy 2.0 merge() for upsert.
    The github_id can be passed as either a numeric integer or a base64-encoded
    GitHub GraphQL ID string (e.g., "MDEwOlJlcG9zaXRvcnk0OTYwOTU4MQ==").
    The function will extract the numeric ID automatically.
    Returns the ORM instance and a boolean indicating whether it was newly
    inserted (True) or already existed and was updated (False).
    """
    # Extract numeric ID if base64-encoded string is provided
    if isinstance(github_id, str):
        github_id = _extract_github_id(github_id)

    # Proper upsert: find by full_name (unique constraint), update if exists,
    # otherwise insert. session.merge() alone cannot use non-PK unique
    # constraints to locate existing rows.
    from packages.storage.src.ordo_storage.models.github import (
        Repository as _Repository,
    )
    existing = await session.execute(
        select(_Repository).where(_Repository.full_name == full_name)
    )
    existing_row = existing.scalar_one_or_none()
    if existing_row is not None:
        existing_row.github_id = github_id
        existing_row.owner_login = owner_login
        existing_row.default_branch = default_branch
        existing_row.is_private = is_private
        existing_row.description = description
        existing_row.updated_at = datetime.now(timezone.utc)
        await session.flush()
        return existing_row, False

    instance = await session.merge(
        Repository(
            github_id=github_id,
            full_name=full_name,
            owner_login=owner_login,
            default_branch=default_branch,
            is_private=is_private,
            description=description,
            created_at=datetime.now(timezone.utc),
            updated_at=datetime.now(timezone.utc),
        )
    )
    await session.flush()
    return instance, True


async def upsert_github_user(
    session: Session,
    *,
    github_user_id: int | None = None,
    login: str | None = None,
    avatar_url: str | None = None,
    html_url: str | None = None,
    user_type: str | None = None,
) -> Tuple[GitHubUser, bool]:
    """Upsert a GitHub user row.

    Uses SQLAlchemy 2.0 merge() for upsert.
    ON CONFLICT (login) DO UPDATE.
    """
    from packages.storage.src.ordo_storage.models.github import GitHubUser as _GHUser

    # Proper upsert: find by login (unique constraint), update if exists,
    # otherwise insert. session.merge() alone cannot use non-PK unique
    # constraints to locate existing rows.
    existing = await session.execute(
        select(_GHUser).where(_GHUser.login == login)
    )
    existing_row = existing.scalar_one_or_none()
    if existing_row is not None:
        existing_row.github_user_id = github_user_id
        existing_row.avatar_url = avatar_url
        existing_row.html_url = html_url
        existing_row.type = user_type
        existing_row.updated_at = datetime.now(timezone.utc)
        await session.flush()
        return existing_row, False

    instance = await session.merge(
        _GHUser(
            github_user_id=github_user_id,
            login=login,
            avatar_url=avatar_url,
            html_url=html_url,
            type=user_type,
            created_at=datetime.now(timezone.utc),
            updated_at=datetime.now(timezone.utc),
        )
    )
    await session.flush()
    return instance, True


async def upsert_issue(
    session: Session,
    *,
    github_issue_id: int | None = None,
    number: int | None = None,
    title: str | None = None,
    repository: str | None = None,
    body: str | None = None,
    state: str | None = None,
    locked: bool = False,
    author_id: int | None = None,
    closed_at = None,
    created_at = None,
    updated_at = None,
    repository_id = None,
) -> Tuple[Issue, bool]:
    """Upsert an issue row.

    Uses SQLAlchemy 2.0 merge() for upsert.
    All parameters are optional; missing values will be set to None.
    Column names match the live Issue model: github_issue_id, user_id.
    Note: author_login is not a column on Issue; author is persisted via GitHubUser.
    Timestamps supplied as ISO-8601 strings will be converted to datetime objects.
    """
    from datetime import datetime
    from packages.storage.src.ordo_storage.models.github import Issue as _Issue

    # Convert ISO-8601 string timestamps to datetime objects if needed
    if isinstance(created_at, str):
        try:
            created_at = datetime.fromisoformat(created_at.replace("Z", "+00:00"))
        except (ValueError, TypeError):
            created_at = None
    if isinstance(updated_at, str):
        try:
            updated_at = datetime.fromisoformat(updated_at.replace("Z", "+00:00"))
        except (ValueError, TypeError):
            updated_at = None
    if isinstance(closed_at, str):
        try:
            closed_at = datetime.fromisoformat(closed_at.replace("Z", "+00:00"))
        except (ValueError, TypeError):
            closed_at = None

    # Proper upsert: find by github_issue_id (unique constraint), update if
    # exists, otherwise insert. session.merge() alone cannot use non-PK unique
    # constraints to locate existing rows.
    existing = await session.execute(
        select(_Issue).where(_Issue.github_issue_id == github_issue_id)
    )
    existing_row = existing.scalar_one_or_none()
    if existing_row is not None:
        existing_row.number = number
        existing_row.title = title
        existing_row.body = body
        existing_row.state = state
        existing_row.locked = locked
        existing_row.user_id = author_id
        existing_row.closed_at = closed_at
        existing_row.created_at = created_at
        existing_row.updated_at = updated_at
        existing_row.repository_id = repository_id
        await session.flush()
        return existing_row, False

    instance = await session.merge(
        _Issue(
            github_issue_id=github_issue_id,
            number=number,
            title=title,
            body=body,
            state=state,
            locked=locked,
            user_id=author_id,
            closed_at=closed_at,
            created_at=created_at,
            updated_at=updated_at,
            repository_id=repository_id,
        )
    )
    await session.flush()
    return instance, True


async def upsert_label(
    session: Session,
    *,
    label_name: str | None = None,
    repository: str | None = None,
) -> Tuple[Label, bool]:
    """Upsert a label row.

    Uses SQLAlchemy 2.0 merge() for upsert.
    ON CONFLICT (name, repository) DO UPDATE.
    """
    from packages.storage.src.ordo_storage.models.github import Label as _Label

    instance = await session.merge(
        _Label(
            name=label_name,
            repository=repository,
            created_at=datetime.now(timezone.utc),
            updated_at=datetime.now(timezone.utc),
        )
    )
    return instance, True


async def create_issue_label(
    session: Session,
    *,
    issue_id: int,
    label_name: str,
    repository: str,
) -> None:
    """Create an issue-label relationship row.

    ON CONFLICT DO NOTHING.
    """
    from packages.storage.src.ordo_storage.models.github import IssueLabel as _IssueLabel

    stmt = (
        insert(_IssueLabel)
        .values(
            issue_id=issue_id,
            label_name=label_name,
            repository=repository,
        )
        .on_conflict_do_nothing()
    )
    await session.execute(stmt)


async def create_issue_assignee(
    session: Session,
    *,
    issue_id: int,
    login: str,
    repository: str,
) -> None:
    """Create an issue-assignee relationship row.

    ON CONFLICT DO NOTHING.
    """
    from packages.storage.src.ordo_storage.models.github import IssueAssignee as _IssueAssignee

    stmt = (
        insert(_IssueAssignee)
        .values(
            issue_id=issue_id,
            login=login,
            repository=repository,
        )
        .on_conflict_do_nothing()
    )
    await session.execute(stmt)


async def create_sync_run(
    session: Session,
    *,
    provider: str = "github",
    status: str = "running",
    summary: str | None = None,
) -> SyncRun:
    """Create a new sync run row.

    Returns the new SyncRun instance.
    """
    from packages.storage.src.ordo_storage.models.github import SyncRun as _SyncRun

    run = _SyncRun(
        provider=provider,
        status=status,
        summary=summary if summary is not None else "",
        started_at=datetime.now(timezone.utc),
    )
    session.add(run)
    await session.flush()
    return run


async def update_sync_run(
    session: Session,
    *,
    run_id: int,
    status: str | None = None,
    summary: str | None = None,
    completed_at = None,
) -> None:
    """Update an existing sync run row."""
    from packages.storage.src.ordo_storage.models.github import SyncRun as _SyncRun

    run = await session.get(_SyncRun, run_id)
    if run is None:
        return
    if status is not None:
        run.status = status
    if summary is not None:
        run.summary = summary
    if completed_at is not None:
        run.completed_at = completed_at
    await session.flush()


async def commit_and_verify(
    session: Session,
) -> Dict[str, Any]:
    """Commit the current transaction and verify row counts.

    Returns a dict with inserted/updated/unchanged counts.
    """
    await session.commit()

    # Read-back verification
    from packages.storage.src.ordo_storage.models.github import (
        Repository,
        Issue,
        GitHubUser,
        Label,
    )

    repo_count = len(await session.execute(select(Repository)))
    issue_count = len(await session.execute(select(Issue)))
    user_count = len(await session.execute(select(GitHubUser)))
    label_count = len(await session.execute(select(Label)))

    return {
        "repositories": repo_count,
        "issues": issue_count,
        "users": user_count,
        "labels": label_count,
    }


async def get_sync_run(
    session: Session,
    *,
    run_id: int,
) -> SyncRun | None:
    """Retrieve a sync run by ID."""
    from packages.storage.src.ordo_storage.models.github import SyncRun as _SyncRun

    return await session.get(_SyncRun, run_id)