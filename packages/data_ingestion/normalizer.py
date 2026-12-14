"""Map supported fields from GitHub API payloads into a stable internal
representation (canonical contract) used by the persistence layer.

Keep three representations separate:
1. Raw GitHub REST/GraphQL response.
2. Validated and normalized ORDO source record.
3. Database persistence mapping (only after mapping is complete).

Do NOT pass raw API payloads directly into SQLAlchemy models without validation
and mapping. Avoid mutating raw payload dictionaries. Avoid dropping fields
needed by persistence.
"""

from __future__ import annotations

from typing import Any, Mapping

from .exceptions import RecordValidationError
from .validators import validate_issue_payload


def normalize_issue(
    payload: Mapping[str, Any],
    *,
    repository: str,
) -> dict[str, Any]:
    """Return a normalized ORDO issue record; callers must validate first.

    This function assumes *payload* has already passed
    :func:`~ordo_ingestion.validators.validate_issue_payload`.

    The returned dict uses ORDO‑internal field names that map directly to
    the existing ``github`` schema columns. Fields not supported by the
    live schema are omitted (callers must check the "Known schema
    mismatches" section before persisting).

    Parameters
    ----------
    payload : Mapping[str, Any]
        A validated GitHub issue payload (no ``pull_request`` property).
    repository : str
        The canonical ``owner/name`` string, e.g. ``"PowerShell/PowerShell"``.

    Returns
    -------
    dict
        Normalized record with ORDO‐internal field names.
    """
    validate_issue_payload(payload)

    # --- Author ---
    user = payload.get("user")
    author = user.get("login") if isinstance(user, dict) else None

    # --- Labels ---
    labels = payload.get("labels") or []
    label_names = [lab["name"].strip() for lab in labels if lab.get("name")]

    # --- Raw GitHub timestamps (already ISO-8601, validated) ---
    created_at = payload.get("created_at")
    updated_at = payload.get("updated_at")
    closed_at = payload.get("closed_at")

    return {
        # ORDO internal field names (map 1:1 to github schema columns)
        "id": payload["id"],  # ORDO internal auto-increment PK
        "github_issue_id": payload["id"],  # GitHub's numeric issue ID
        "number": payload["number"],  # Repository-local issue number
        "repository": repository.strip(),
        "title": payload["title"].strip(),
        "body": payload.get("body"),  # preserve null; do not invent text
        "state": payload["state"].lower(),
        "author_login": author,  # will be resolved to github_users.id later
        "labels": label_names,
        "created_at": created_at,
        "updated_at": updated_at,
        "closed_at": closed_at,
        "html_url": payload.get("html_url"),  # may be None; do not persist
        # Internal tracking flags
        "_is_pull_request": "pull_request" in payload,
    }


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
            for delimiter in ['Repository', 'Issue']:
                if delimiter in id_str:
                    num_part = id_str.split(delimiter)[1]
                    if num_part.isdigit():
                        return int(num_part)
        # Try direct numeric
        if github_id_base64.isdigit():
            return int(github_id_base64)
        return None
    except Exception:
        return None


def normalize_repository(
    payload: Mapping[str, Any],
) -> dict[str, Any]:
    """Normalize a GitHub repository payload into ORDO internal fields.

    Returns a dict with columns that map to ``github.repositories``.
    Handles both REST API and GraphQL payload formats.
    Fields not present in the payload are set to ``None``.
    """
    if not isinstance(payload, Mapping):
        raise RecordValidationError("Repository payload must be an object")

    # Extract numeric GitHub ID (handle both integer and base64-encoded string)
    github_id_raw = payload.get("id")
    github_id = _extract_github_id(github_id_raw) if isinstance(github_id_raw, str) else github_id_raw

    # GraphQL returns 'name' as the repository name; construct full_name
    # Since we removed fullName from the GraphQL query, use name field
    # and construct full_name as "name/name" or use url if available
    name = payload.get("name")
    url = payload.get("url")
    
    # Try to construct full_name from URL: https://github.com/owner/name
    full_name = None
    if url and isinstance(url, str):
        # Extract path from GitHub URL
        import re
        match = re.search(r'github\.com/([^/]+)/([^/]+)(?:\.git)?$', url)
        if match:
            full_name = f"{match.group(1)}/{match.group(2)}"
    
    # Fall back to name/name if URL doesn't have the format
    if full_name is None and name:
        full_name = f"{name}/{name}"
    
    return {
        "github_id": github_id,  # Numeric GitHub ID (extracted from base64 if needed)
        "full_name": full_name,  # "owner/repo" format
        "owner_login": payload.get("owner", {}).get("login") if isinstance(payload.get("owner"), dict) else None,
        "default_branch": payload.get("default_branch"),
        "is_private": payload.get("private"),  # bool or None
        "description": payload.get("description"),
        "created_at": payload.get("created_at"),
        "updated_at": payload.get("updated_at"),
        "last_synced_at": None,  # set by ingestion pipeline on each sync
    }


def normalize_user(
    payload: Mapping[str, Any],
) -> dict[str, Any]:
    """Normalize a GitHub user payload into ORDO internal fields.

    Maps to ``github.github_users`` columns.
    """
    if not isinstance(payload, Mapping):
        raise RecordValidationError("User payload must be an object")

    return {
        "github_user_id": payload.get("id"),  # GitHub numeric user ID
        "login": payload.get("login"),  # unique login name
        "avatar_url": payload.get("avatar_url"),
        "html_url": payload.get("html_url"),
        "user_type": payload.get("type"),  # "User" or "Organization"
        "created_at": payload.get("created_at"),
        "updated_at": payload.get("updated_at"),
    }


def normalize_label(
    payload: Mapping[str, Any],
    *,
    repository_id: int,
) -> dict[str, Any]:
    """Normalize a GitHub label payload.

    Maps to ``github.labels`` columns. The ``repository_id`` is the ORDO
    internal repository primary key (available after the repository has
    been upserted and flushed).
    """
    if not isinstance(payload, Mapping):
        raise RecordValidationError("Label payload must be an object")

    return {
        "github_label_id": payload.get("id"),  # GitHub numeric label ID
        "name": payload.get("name"),  # must be unique per repo
        "color": payload.get("color"),
        "description": payload.get("description"),
        "repository_id": repository_id,  # FK to repositories.id
        "created_at": payload.get("created_at"),
        "updated_at": payload.get("updated_at"),
    }


def normalize_assignee(
    payload: Mapping[str, Any],
) -> dict[str, Any]:
    """Normalize a GitHub assignee user payload.

    Maps to the assignee side of ``github.issue_assignees``.
    """
    if not isinstance(payload, Mapping):
        raise RecordValidationError("Assignee payload must be an object")

    return {
        "github_user_id": payload.get("id"),  # GitHub numeric user ID
        "login": payload.get("login"),  # for debugging / logs
    }


def normalize_comment(
    payload: Mapping[str, Any],
) -> dict[str, Any]:
    """Normalize a GitHub comment payload.

    Maps to ``github.issue_comments`` columns.
    Note: the payload ``id`` is the database-internal auto-increment PK,
    NOT GitHub's external comment ID (since the column ``github_comment_id``
    does not exist in the live schema).
    """
    if not isinstance(payload, Mapping):
        raise RecordValidationError("Comment payload must be an object")

    return {
        "id": payload.get("id"),  # DB auto-increment PK (also used for ON CONFLICT)
        "issue_id": payload.get("issue_id"),  # FK to github.issues.id
        "user_id": payload.get("user_id"),  # FK to github.github_users.id
        "body": payload.get("body"),  # may be None
        "created_at": payload.get("created_at"),
    }


def normalize_event(
    payload: Mapping[str, Any],
) -> dict[str, Any]:
    """Normalize a GitHub timeline event payload.

    Maps to ``github.issue_events`` columns.
    The payload ``id`` is the database-internal PK; there is no
    ``github_event_id`` column in the live schema.
    """
    if not isinstance(payload, Mapping):
        raise RecordValidationError("Event payload must be an object")

    return {
        "id": payload.get("id"),  # DB auto-increment PK
        "issue_id": payload.get("issue_id"),  # FK to github.issues.id
        "event_type": payload.get("event_type"),
        "actor_login": payload.get("actor_login"),
        "created_at": payload.get("created_at"),
        "event_data": payload.get("event_data"),
    }


def normalize_pull_request(
    payload: Mapping[str, Any],
) -> dict[str, Any]:
    """Normalize a GitHub pull request payload.

    Maps to ``github.pull_requests`` columns.
    """
    if not isinstance(payload, Mapping):
        raise RecordValidationError("PR payload must be an object")

    return {
        "github_pull_request_id": payload.get("id"),  # GitHub numeric PR ID
        "number": payload.get("number"),  # repo-local PR number
        "title": payload.get("title"),
        "body": payload.get("body"),
        "state": payload.get("state"),
        "head_ref": payload.get("head_ref"),
        "base_ref": payload.get("base_ref"),
        "merged": payload.get("merged"),
        "created_at": payload.get("created_at"),
        "updated_at": payload.get("updated_at"),
    }


def normalize_pull_request_commit(
    payload: Mapping[str, Any],
) -> dict[str, Any]:
    """Normalize a PR commit payload.

    Maps to ``github.pull_request_commits`` columns.
    Note: the ``sha`` field is the commit SHA; there is no guaranteed
    unique constraint on ``(pull_request_id, sha)`` in the live schema.
    """
    if not isinstance(payload, Mapping):
        raise RecordValidationError("PR commit payload must be an object")

    return {
        "id": payload.get("id"),  # DB auto-increment PK (used for ON CONFLICT)
        "pull_request_id": payload.get("pull_request_id"),  # FK
        "sha": payload.get("sha"),  # commit SHA (40-char hex string)
        "message": payload.get("message"),
        "created_at": payload.get("created_at"),
    }


def normalize_pull_request_review(
    payload: Mapping[str, Any],
) -> dict[str, Any]:
    """Normalize a PR review payload.

    Maps to ``github.pull_request_reviews`` columns.
    Note: the ``id`` is the DB PK; there is no ``(pull_request_id, reviewer_id)``
    unique constraint in the live schema, so duplicate handling must be
    tracked in ``sync_runs.summary`` counters.
    """
    if not isinstance(payload, Mapping):
        raise RecordValidationError("PR review payload must be an object")

    return {
        "id": payload.get("id"),  # DB auto-increment PK
        "pull_request_id": payload.get("pull_request_id"),  # FK
        "reviewer_id": payload.get("reviewer_id"),  # FK to github_users.id
        "state": payload.get("state"),
        "body": payload.get("body"),
        "submitted_at": payload.get("submitted_at"),
        "created_at": payload.get("created_at"),
    }
