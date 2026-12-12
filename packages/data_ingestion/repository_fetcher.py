"""Fetch repository metadata and issue pages from the PowerShell repository.

Responsibilities:
- Fetch repository metadata using GraphQL.
- Optionally use REST repository metadata if needed to fill supported fields.
- Validate repository identity matches ``PowerShell/PowerShell``.
- Return normalized repository metadata.
- Do not persist directly; persistence belongs to the persistence adapter.

Phase 2 implementation: bounded extraction without loading the full
repository issue history into memory.
"""

from __future__ import annotations

from typing import Any

from .config import IngestionConfig
from .exceptions import SchemaMismatchError
from .graphql_client import GraphQLClient
from .graphql_queries import REPOSITORY_METADATA_QUERY
from .client import GitHubClient
from .repository_parser import parse_issues_url, validate_repository_identity


def fetch_repository_metadata(
    config: IngestionConfig,
) -> dict[str, Any]:
    """Fetch repository metadata via GitHub GraphQL.

    Returns a dict with the fields needed for ``upsert_repository``.
    Raises ``SchemaMismatchError`` if the GraphQL response is missing the
    expected ``repository`` key.

    Example
    -------
    >>> meta = fetch_repository_metadata(config)
    >>> meta["full_name"]
    "PowerShell/PowerShell"
    >>> meta["github_id"]
    123456
    """
    validate_repository_identity(config.repository.split("/")[0], config.repository.split("/")[1])

    graphql_client = GraphQLClient(config)
    gq_data = graphql_client.execute(
        REPOSITORY_METADATA_QUERY,
        variables={"owner": config.repository.split("/")[0], "repository": config.repository.split("/")[1]},
    )

    repo_payload = gq_data.get("repository")
    if not repo_payload:
        raise SchemaMismatchError(
            "GraphQL did not return a repository result",
            missing_column="repository",
        )

    # Normalise the payload into a flat dict of supported fields.
    normalized: dict[str, Any] = {}

    # Repository numeric ID (global Node ID converted to integer where possible)
    raw_id = repo_payload.get("id")
    normalized["github_id"] = (
        int(raw_id) if raw_id is not None and str(raw_id).isdigit() else None
    )

    # Full name and owner
    normalized["full_name"] = repo_payload.get("fullName")
    owner_login = normalized["full_name"].split("/")[0] if "/" in normalized.get("full_name", "") else None
    normalized["owner_login"] = owner_login

    # Description, visibility, default branch
    normalized["description"] = repo_payload.get("description")
    normalized["is_private"] = repo_payload.get("isPrivate", False)
    normalized["default_branch"] = (
        repo_payload.get("defaultBranchRef", {})
        .get("name") if repo_payload.get("defaultBranchRef") else None
    )

    # URLs and timestamps
    normalized["url"] = repo_payload.get("url")
    normalized["visibility"] = repo_payload.get("visibility")

    # Object fields (disk usage, quotas)
    repo_object = repo_payload.get("object", {})
    if isinstance(repo_object, dict):
        normalized["disk_usage"] = repo_object.get("diskUsage")
        quotas = repo_object.get("quotas", {})
        if isinstance(quotas, dict):
            normalized["quota_total_size"] = quotas.get("totalSize")
            normalized["quota_used_size"] = quotas.get("usedSize")
            normalized["quota_path"] = quotas.get("path")

    return normalized


def fetch_first_issue_page(
    config: IngestionConfig,
    *,
    include_pull_requests: bool = False,
) -> dict[str, Any]:
    """Fetch the first REST page of issues (up to ``per_page=100``).

    Returns a dict with:
    - ``issues``: list of ordinary issue payloads (no ``pull_request`` property)
    - ``pull_requests``: list of PR payloads (if ``include_pull_requests=True``)
    - ``pr_excluded``: count of PR objects excluded from ``issues``
    - ``next_page_url``: the Link ``rel="next`` URL if more pages exist, else ``None``
    - ``pages_fetched``: number of pages retrieved (always 1 for this entry point)
    - ``truncated``: True if ``max_pages`` limit was reached before natural end

    The function **always** fetches only page 1 and returns immediately —
    it does not wait for subsequent pages. This is the core ORDO progressive
    ingestion requirement (Section 6.1).

    Example
    -------
    >>> result = fetch_first_issue_page(config)
    >>> len(result["issues"])
    42
    >>> result["pr_excluded"]
    5
    >>> result["next_page_url"]
    "https://api.github.com/repos/PowerShell/PowerShell/issues?state=all&per_page=100&page=2"
    """
    from .issue_fetcher import fetch_issues

    rest_client = GitHubClient(config)

    fetch_result = fetch_issues(
        rest_client,
        config,
        include_pull_requests=include_pull_requests,
    )

    # Ensure next_page_url is populated from the fetch result
    # (fetch_issues returns None; we extract from its internal state via the
    # last iter_issue_payloads call. For simplicity, re-query the next link
    # here using the same logic.)
    url = f"{config.api_base_url}/repos/{config.repository}/issues"
    params: dict[str, Any] = {
        "state": "all",
        "per_page": config.per_page,
        "page": 1,
    }
    payload, headers = rest_client.get_json(url, params=params)
    next_page_url = _extract_next_link(headers.get("Link", ""), config.api_base_url)

    return {
        "issues": fetch_result["issues"],
        "pull_requests": fetch_result["pull_requests"],
        "pr_excluded": fetch_result["pr_excluded"],
        "next_page_url": next_page_url,
        "pages_fetched": fetch_result["pages_fetched"],
        "truncated": fetch_result["truncated"],
    }


def _extract_next_link(
    link_header: str, api_base_url: str
) -> str | None:
    """Extract the ``rel="next"`` URL from a GitHub Link header.

    Returns ``None`` when no valid next link exists.
    Raises ``ResponseValidationError`` if the link points to an unapproved host.
    """
    if not link_header:
        return None

    base = api_base_url
    for item in link_header.split(","):
        item = item.strip()
        if not item:
            continue
        parts = item.split(";")
        if not parts:
            continue
        target = parts[0].strip()
        relation = None
        for part in parts[1:]:
            part = part.strip()
            if part.startswith('rel="') and part.endswith('"'):
                relation = part[5:-1]
                break
        if relation != "next":
            continue
        if not target.startswith("<") or not target.endswith(">"):
            continue
        candidate = target[1:-1]
        parsed = __import__("urllib.parse").urlparse(candidate)
        if parsed.scheme != "https" or parsed.netloc != base:
            from .exceptions import ResponseValidationError as _Rve
            raise _Rve("Pagination link points to an unapproved host")
        return candidate
    return None