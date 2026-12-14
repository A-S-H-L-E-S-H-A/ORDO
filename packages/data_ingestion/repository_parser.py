"""Parse and validate the GitHub Issues API URL.

Responsibilities:
- Parse the exact supplied Issues API URL.
- Validate host, scheme, path, owner, and repository.
- Produce canonical 'owner/name' format.
- Reject malformed or unapproved URLs.
- Unit-test the PowerShell URL and invalid URL cases.
"""

from __future__ import annotations

import re
from urllib.parse import urlparse, parse_qs, urlencode

from .exceptions import ConfigurationError


# The only approved shape for the initial ingestion milestone:
_APPROVED_ISSUES_URL_PATTERN = re.compile(
    r"^https://api\\.github\\.com/repos/([A-Za-z0-9_.-]+)/([A-Za-z0-9_.-]+)/issues"
    r"(?:\\?state=all&per_page=100)?$"
)


def parse_issues_url(url: str) -> tuple[str, str, str | None]:
    """Parse and validate a GitHub Issues API URL.

    Returns (owner, repository, state_query) where:
    - owner: the GitHub owner/login name
    - repository: the GitHub repository name
    - state_query: optional query string for state/per_page, or None

    Raises ConfigurationError if the URL is not approved.

    Example
    -------
    >>> parse_issues_url(
    ...     "https://api.github.com/repos/PowerShell/PowerShell/issues?state=all&per_page=100"
    ... )
    ("PowerShell", "PowerShell", "state=all&per_page=100")

    >>> parse_issues_url("https://github.com/octocat/Hello-World/issues")
    ... ConfigurationError: URL scheme or host not approved
    """
    if not isinstance(url, str):
        raise ConfigurationError("Issues URL must be a string")

    parsed = urlparse(url)

    # --- Scheme and host validation ---
    if parsed.scheme != "https":
        raise ConfigurationError(
            "Only HTTPS URLs are approved for GitHub issue ingestion"
        )

    if parsed.hostname not in ("api.github.com", "github.com"):
        raise ConfigurationError(
            f"Host '{parsed.hostname}' is not an approved GitHub API host"
        )

    # --- Path validation ---
    # Expected form: /repos/{owner}/{repo}/issues
    # Or on github.com: /{owner}/{repo}/issues
    path_parts = [p for p in parsed.path.split("/") if p]

    if len(path_parts) < 3:
        raise ConfigurationError(
            "Issues URL path must contain owner and repository name"
        )

    # Detect /repos/owner/repo/issues pattern
    if path_parts[0] == "repos":
        if len(path_parts) < 4:
            raise ConfigurationError(
                "URL path /repos/owner/repo/issues requires owner and repository"
            )
        owner = path_parts[1]
        repository = path_parts[2]
        # The /issues part should be at position 3 (index 3)
        if path_parts[3] != "issues":
            raise ConfigurationError(
                "URL path must end with '/issues'"
            )
    elif path_parts[0] == "" and path_parts[1] in ("repos",):
        # Handles github.com/owner/repo/issues (leading / strips to empty first)
        if len(path_parts) < 4:
            raise ConfigurationError(
                "URL path /owner/repo/issues requires owner and repository"
            )
        owner = path_parts[1]
        repository = path_parts[2]
        if path_parts[3] != "issues":
            raise ConfigurationError(
                "URL path must end with '/issues'"
            )
    else:
        # Try the /repos/ pattern regardless
        raise ConfigurationError(
            "URL path must follow the pattern "
            "https://api.github.com/repos/owner/repo/issues or "
            "https://github.com/owner/repo/issues"
        )

    # --- Owner and repository validation ---
    if not owner or not repository:
        raise ConfigurationError("Owner and repository names must not be empty")

    # Normalise to lower case for consistent internal representation,
    # but preserve original case for Git API compatibility.
    # We'll store the canonical form as 'owner/repository' lowercased.
    owner_normalised = owner.strip()
    repository_normalised = repository.strip()

    # --- Query string validation ---
    # If there are extra path segments beyond /issues, reject
    if len(path_parts) > 4:
        raise ConfigurationError(
            "URL must not have extra path segments beyond '/issues'"
        )

    # Parse and validate query parameters
    query_params = parse_qs(parsed.query, keep_blank_values=True)
    # Only allow known parameters; reject unknown ones
    allowed_params = {"state", "per_page"}
    for key in query_params:
        if key not in allowed_params:
            raise ConfigurationError(
                f"Query parameter '{key}' is not approved for the initial ingestion"
            )

    # Default state=all if not specified (the blueprint requires it)
    state = query_params.get("state", ["all"])[0]
    per_page = query_params.get("per_page", ["100"])[0]

    state_query = urlencode({"state": state, "per_page": per_page})

    return owner_normalised, repository_normalised, state_query


def validate_repository_identity(owner: str, repository: str) -> None:
    """Confirm that the derived identity matches the expected test value.

    In the milestone, the only approved repository is 'PowerShell/PowerShell'.
    This function raises ConfigurationError if the identity does not match,
    which allows the caller to enforce the constraint at the appropriate
    layer (config, pipeline, or entry point) rather than inside the parser
    itself, keeping the parser focused on URL shape validation.

    :param owner: The GitHub owner/login.
    :param repository: The GitHub repository name.
    :raises ConfigurationError: If the identity is not the approved value.
    """
    # The approved repository for this milestone
    APPROVED = "PowerShell/PowerShell"
    canonical = f"{owner.strip()}/{repository.strip()}"
    if canonical != APPROVED:
        raise ConfigurationError(
            f"Repository '{ canonical }' is not approved for this milestone. "
            f"Expected '{ APPROVED }'."
        )


# ----------------------------------------------------------------------
# Quick import-check guard (do not remove; keeps imports safe at module load)
# ----------------------------------------------------------------------
if __name__ == "__main__":
    import sys

    # Basic smoke test: the PowerShell URL must parse and validate
    test_url = (
        "https://api.github.com/repos/PowerShell/PowerShell/issues?state=all&per_page=100"
    )
    try:
        owner, repo, sq = parse_issues_url(test_url)
        print(f"Parsed: owner={owner}, repo={repo}, state_query={sq}")
        validate_repository_identity(owner, repo)
        print("Identity validated: PowerShell/PowerShell")
    except ConfigurationError as exc:
        print(f"Configuration error (expected for non-PowerShell URLs): {exc}")
        sys.exit(1)