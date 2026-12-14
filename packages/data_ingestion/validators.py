"""Validate minimum required issue fields and shapes.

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
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Mapping

from .exceptions import RecordValidationError, GitHubAPIError


def _is_int_not_bool(value: Any) -> bool:
    """Return True if value is an int but not a bool (bool is a subclass of int)."""
    return isinstance(value, int) and not isinstance(value, bool)


def _valid_iso8601(value: Any, *, optional: bool = False) -> bool:
    """Check that *value* is a valid ISO-8601 timestamp (or null when optional)."""
    if value is None:
        return optional
    if not isinstance(value, str) or not value.strip():
        return False
    try:
        # Normalise 'Z' suffix to +00:00 for fromisoformat compatibility
        ts = value.replace("Z", "+00:00")
        datetime.fromisoformat(ts)
        return True
    except ValueError:
        return False


def validate_issue_payload(payload: Mapping[str, Any]) -> None:
    """Raise a safe error if required fields have invalid shapes or types.

    This function validates the *shape* of a single GitHub issue payload
    fresh from the REST API. It does NOT validate ORDO-internal constraints
    (those are checked in the normalizer / persistence layer).

    Parameters
    ----------
    payload : Mapping[str, Any]
        A single JSON object from the GitHub Issues API response.

    Raises
    ------
    RecordValidationError
        If any required field has an invalid shape or type.
    """
    if not isinstance(payload, Mapping):
        raise RecordValidationError("Issue record must be an object")

    # --- Core identifiers ---
    if not _is_int_not_bool(payload.get("id")) or payload["id"] <= 0:
        raise RecordValidationError("Issue record has an invalid id")

    if not _is_int_not_bool(payload.get("number")) or payload["number"] <= 0:
        raise RecordValidationError("Issue record has an invalid number")

    # --- Title ---
    title = payload.get("title")
    if not isinstance(title, str) or not title.strip():
        raise RecordValidationError("Issue record has an empty or invalid title")

    # --- State ---
    state = payload.get("state")
    if not isinstance(state, str) or state.lower() not in {"open", "closed"}:
        raise RecordValidationError("Issue record has an unsupported state")

    # --- Body ---
    body = payload.get("body")
    if body is not None and not isinstance(body, str):
        raise RecordValidationError("Issue record body must be a string or null")

    # --- Labels (optional but shape-validated when present) ---
    labels = payload.get("labels")
    if labels is not None and not isinstance(labels, list):
        raise RecordValidationError("Issue record labels must be a list or null")
    for label in (labels or []):
        if not isinstance(label, dict):
            raise RecordValidationError("Issue record contains a malformed label")
        if not isinstance(label.get("name"), str):
            raise RecordValidationError("Issue record label name must be a string")

    # --- User/author (optional) ---
    user = payload.get("user")
    if user is not None:
        if not isinstance(user, dict):
            raise RecordValidationError("Issue record user must be an object or null")
        login = user.get("login")
        if login is not None and not isinstance(login, str):
            raise RecordValidationError("Issue record author login must be a string")

    # --- Timestamps ---
    ts_fields = {
        "created_at": payload.get("created_at"),
        "updated_at": payload.get("updated_at"),
        "closed_at": payload.get("closed_at"),
    }
    for fname, fvalue in ts_fields.items():
        if not _valid_iso8601(fvalue, optional=(fname == "closed_at")):
            raise RecordValidationError(f"Issue record has an invalid {fname}")

    # --- HTML URL (optional; if present, must be valid HTTPS GitHub URL) ---
    html_url = payload.get("html_url")
    if html_url is not None:
        if not isinstance(html_url, str):
            raise RecordValidationError("Issue record html_url must be a string or null")
        # Basic validation: must be HTTPS GitHub URL
        try:
            from urllib.parse import urlparse
            parsed = urlparse(html_url)
            if parsed.scheme != "https" or parsed.hostname != "github.com":
                raise RecordValidationError(
                    "Issue record html_url must use github.com HTTPS"
                )
        except Exception:
            raise RecordValidationError("Issue record html_url has an invalid format")


def validate_repository_payload(payload: Mapping[str, Any]) -> None:
    """Validate a GitHub repository payload fresh from the REST/GraphQL API.

    Parameters
    ----------
    payload : Mapping[str, Any]
        Repository JSON object.

    Raises
    ------
    RecordValidationError
        If required fields are missing or have invalid shapes.
    """
    if not isinstance(payload, Mapping):
        raise RecordValidationError("Repository record must be an object")

    if not _is_int_not_bool(payload.get("id")) or payload["id"] <= 0:
        raise RecordValidationError("Repository record has an invalid id")

    if not isinstance(payload.get("full_name"), str) or not payload["full_name"].strip():
        raise RecordValidationError("Repository record must have a non-empty full_name")

    if not isinstance(payload.get("name"), str) or not payload["name"].strip():
        raise RecordValidationError("Repository record must have a non-empty name")


def validate_user_payload(payload: Mapping[str, Any]) -> None:
    """Validate a GitHub user payload.

    Parameters
    ----------
    payload : Mapping[str, Any]
        User JSON object from the GitHub API.

    Raises
    ------
    RecordValidationError
        If required fields are missing or have invalid shapes.
    """
    if not isinstance(payload, Mapping):
        raise RecordValidationError("User record must be an object")

    if not _is_int_not_bool(payload.get("id")) or payload["id"] <= 0:
        raise RecordValidationError("User record has an invalid id")

    login = payload.get("login")
    if not isinstance(login, str) or not login.strip():
        raise RecordValidationError("User record must have a non-empty login")


def validate_timestamp_payload(
    payload: Mapping[str, Any],
    *,
    required: bool = True,
) -> None:
    """Validate that a payload contains valid timestamp fields.

    Parameters
    ----------
    payload : Mapping[str, Any]
        Payload dict that should contain 'created_at' and optionally 'updated_at'.
    required : bool
        If True, both created_at and updated_at must be present and valid.
        If False, only validate those that are present.
    """
    created = payload.get("created_at")
    updated = payload.get("updated_at")

    if required:
        if not _valid_iso8601(created):
            raise RecordValidationError("Payload has an invalid created_at")
        if not _valid_iso8601(updated):
            raise RecordValidationError("Payload has an invalid updated_at")
    else:
        if created is not None and not _valid_iso8601(created):
            raise RecordValidationError("Payload has an invalid created_at")
        if updated is not None and not _valid_iso8601(updated):
            raise RecordValidationError("Payload has an invalid updated_at")


# ------------------------------------------------------------------
# Quick smoke test (remove or guard for production)
# ------------------------------------------------------------------
if __name__ == "__main__":
    import sys

    # Valid issue
    valid = {
        "id": 123456,
        "number": 42,
        "title": "Login fails after token refresh",
        "body": None,
        "state": "open",
        "user": {"login": "example-user"},
        "labels": [{"name": "bug"}, {"name": "auth"}],
        "created_at": "2026-01-02T03:04:05Z",
        "updated_at": "2026-01-03T04:05:06Z",
        "closed_at": None,
    }
    try:
        validate_issue_payload(valid)
        print("Valid issue: PASS")
    except Exception as exc:
        print(f"Valid issue: FAIL - {exc}")
        sys.exit(1)

    # Invalid: empty title
    try:
        validate_issue_payload({"id": 1, "number": 1, "title": "", "state": "open"})
        print("Empty title: FAIL - should have raised")
        sys.exit(1)
    except RecordValidationError:
        print("Empty title: PASS (correctly rejected)")

    # Invalid timestamp
    try:
        validate_issue_payload({
            "id": 1, "number": 1, "title": "X", "state": "open",
            "created_at": "not-a-timestamp", "updated_at": "also-bad"
        })
        print("Invalid timestamp: FAIL - should have raised")
        sys.exit(1)
    except RecordValidationError:
        print("Invalid timestamp: PASS (correctly rejected)")

    print("All validator smoke tests PASSED")
