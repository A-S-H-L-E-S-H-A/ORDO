"""Fetch GitHub issue payloads with pagination, issue/PR separation, and bounded pages.

Responsibilities:
- Fetch the first REST page of issues with state=all&per_page=100.
- Expose a page-oriented iterator or method.
- Parse the REST Link header safely for next-page URLs.
- Fetch later pages using the exact next link.
- Detect repeated links and page-limit truncation.
- Separate issue objects from PR objects using the 'pull_request' property.
- Return page metadata, next link, and counts.
- Do not accumulate the entire repository in memory before persisting.
- Do not own database writes.
"""

from __future__ import annotations

from collections.abc import Iterator, Mapping
from typing import Any
from urllib.parse import urlparse

from .client import GitHubClient
from .config import IngestionConfig
from .exceptions import ResponseValidationError


def _next_link(link_header: str | None, *, api_base_url: str) -> str | None:
    """Return the rel=next URL only when it points at the configured API host.

    Returns None if no next link is found (e.g., single page, no Link header).
    """
    if not link_header:
        return None

    base_host = urlparse(api_base_url).netloc  # e.g. "api.github.com"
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
                relation = part[5:-1]  # strip rel="..."
                break
        if relation != "next":
            continue
        if not target.startswith("<") or not target.endswith(">"):
            continue
        candidate = target[1:-1]  # strip <...>
        parsed = urlparse(candidate)
        if parsed.scheme != "https" or parsed.netloc != base_host:
            # Link points to unapproved host – skip this link, not a fatal error
            return None
        return candidate
    return None


def iter_issue_payloads(
    client: GitHubClient,
    config: IngestionConfig,
) -> Iterator[Mapping[str, Any]]:
    """Yield raw issue objects from a bounded number of pages.

    Parameters
    ----------
    client : GitHubClient
        Configured REST client with auth and retry policy.
    config : IngestionConfig
        Page size, max pages, timeout, etc.

    Yields
    ------
    dict
        A single issue/ PR payload object from the GitHub REST response.
    """
    # First page: use explicit params (state=all is required)
    url = f"{config.api_base_url}/repos/{config.repository}/issues"
    params: dict[str, Any] = {
        "state": "all",
        "per_page": config.per_page,
        "page": 1,
    }
    visited: set[str] = set()

    for _page_number in range(1, config.max_pages + 1):
        payload, headers = client.get_json(url, params=params)
        if not isinstance(payload, list):
            raise ResponseValidationError(
                "Issue collection response must be a JSON array"
            )

        for item in payload:
            if not isinstance(item, dict):
                raise ResponseValidationError(
                    "Issue collection contains a non-object item"
                )
            yield item

        # Pagination: follow the Link header
        next_url = _next_link(headers.get("Link"), api_base_url=config.api_base_url)
        if not next_url:
            # No more pages – yield completed and return
            return
        if next_url in visited or next_url == url:
            from .exceptions import ResponseValidationError as _Rve
            raise _Rve("Repeated pagination link detected")
        visited.add(next_url)
        url = next_url
        # Subsequent pages: the Link URL already contains its page/query params
        params = None

    # If we exit the loop, max_pages was reached without a natural end.
    # Do NOT report this as "complete"; the caller must treat as truncated.
    # The return type (Iterator) will have already yielded all items up to
    # the page limit, but the caller should check the final result metadata.


def fetch_issues(
    client: GitHubClient,
    config: IngestionConfig,
    *,
    include_pull_requests: bool = False,
    start_url: str | None = None,
    max_pages: int | None = None,
) -> dict[str, Any]:
    """Fetch, validate, and categorize issues from bounded pages.

    Parameters
    ----------
    client : GitHubClient
        Configured REST client with auth and retry policy.
    config : IngestionConfig
        Page size, max pages, timeout, etc.
    include_pull_requests : bool
        If True, PR objects are included in the ``pull_requests`` list.
        If False, they are excluded from ``issues`` and counted separately.
    start_url : str, optional
        A full REST URL to start fetching from (e.g. a saved ``next_page_url``
        from a prior continuation). If None, the first page is fetched from
        the configured repository endpoint with ``state=all&per_page=100``.
    max_pages : int, optional
        Maximum number of pages to fetch. Overrides ``config.max_pages``
        when provided. Used to fetch exactly one page at a time during
        progressive ingestion.

    Returns a dict with:
    - 'issues': list of ordinary issue dicts (no pull_request property)
    - 'pull_requests': list of PR dicts (if include_pull_requests=True)
    - 'pr_excluded': count of PR objects excluded from 'issues'
    - 'next_page_url': the Link next URL if more pages exist, else None
    - 'pages_fetched': number of pages retrieved
    - 'truncated': True if max_pages limit was reached before natural end

    .. note::
        Pull request objects (those with a ``pull_request`` property in the
        REST response) are **always** excluded from the ``issues`` list unless
        ``include_pull_requests=True``. This follows the approved division of
        responsibility documented in the ORDO blueprint (Section 5.1).
    """
    issues: list[dict[str, Any]] = []
    pull_requests: list[dict[str, Any]] = []
    pr_excluded = 0
    pages_fetched = 0
    truncated = False
    next_page_url: str | None = None

    # Build the starting URL. When resuming from a checkpoint, use the
    # stored next_page_url directly; otherwise build the first-page URL.
    url = start_url or (
        f"{config.api_base_url}/repos/{config.repository}/issues"
    )
    params: dict[str, Any] | None = (
        None
        if start_url
        else {
            "state": "all",
            "per_page": config.per_page,
            "page": 1,
        }
    )
    visited: set[str] = set()

    effective_max_pages = max_pages if max_pages is not None else config.max_pages

    for _page_number in range(1, effective_max_pages + 1):
        payload, headers = client.get_json(url, params=params)
        if not isinstance(payload, list):
            raise ResponseValidationError(
                "Issue collection response must be a JSON array"
            )

        for item in payload:
            if not isinstance(item, dict):
                raise ResponseValidationError(
                    "Issue collection contains a non-object item"
                )

            # Classify: separate ordinary issues from pull requests
            is_pull_request = "pull_request" in item
            if is_pull_request:
                if include_pull_requests:
                    pull_requests.append(item)
                else:
                    pr_excluded += 1
                continue

            # Ordinary issue – add to results
            issues.append(item)

        pages_fetched += 1

        # Pagination: follow the Link header rel=next
        next_url = _next_link(headers.get("Link"), api_base_url=config.api_base_url)
        if not next_url:
            # No more pages – natural end of pagination
            next_page_url = None
            break

        if next_url in visited or next_url == url:
            raise ResponseValidationError("Repeated pagination link detected")
        visited.add(next_url)
        next_page_url = next_url
        url = next_url
        # The Link URL already contains its page/query params
        params = None

    # If we exited the loop without a natural break, max_pages was reached
    if pages_fetched >= effective_max_pages and next_page_url is not None:
        truncated = True

    return {
        "issues": issues,
        "pull_requests": pull_requests,
        "pr_excluded": pr_excluded,
        "next_page_url": next_page_url,
        "pages_fetched": pages_fetched,
        "truncated": truncated,
    }
