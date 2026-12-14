"""Send authenticated POST requests to the GitHub GraphQL API.

This client respects the project's approved secret/environment mechanism for
the GitHub token. It does NOT hardcode tokens and never prints authorization
headers or token values to logs or stdout.
"""

from __future__ import annotations

import json
from typing import Any

import requests

from .config import IngestionConfig
from .exceptions import GitHubAPIError, ResponseValidationError


_GRAPHQL_ENDPOINT = "https://api.github.com/graphql"


class GraphQLClient:
    """Authenticated GraphQL client for GitHub API."""

    def __init__(self, config: IngestionConfig) -> None:
        self.config = config
        self._endpoint = _GRAPHQL_ENDPOINT

    def _build_headers(self) -> dict[str, str]:
        """Return headers for GraphQL POST requests."""
        headers: dict[str, str] = {
            "Accept": "application/json",
            "Content-Type": "application/json",
            "User-Agent": "ORDO-data-ingestion",
        }
        if self.config.token:
            headers["Authorization"] = f"Bearer {self.config.token}"
        return headers

    def _format_error(self, message: str, *, retryable: bool = False) -> GitHubAPIError:
        """Build a controlled GitHubAPIError from a GraphQL response."""
        return GitHubAPIError(
            message,
            status_code=None,
            retryable=retryable,
        )

    def execute(
        self,
        query: str,
        *,
        variables: dict[str, Any] | None = None,
        timeout: float | None = None,
    ) -> dict[str, Any]:
        """Execute a GraphQL query with variables.

        Returns the parsed ``data`` dict from the response.
        Raises ``GitHubAPIError`` if the operation cannot be completed safely.

        :param query: The GraphQL query string (variables must use $var syntax).
        :param variables: Mapping of variable names to values (passed separately
            from the query text to avoid injection).
        :param timeout: Override the default timeout in seconds.
        :return: ``dict`` representing the ``data`` portion of a successful
            response.
        :raises GitHubAPIError: If the HTTP or GraphQL level indicates failure.
        """
        payload: dict[str, Any] = {
            "query": query,
            "variables": variables or {},
        }

        timeout_val = timeout or self.config.timeout_seconds if hasattr(self.config, "timeout_seconds") else 15.0

        try:
            response = requests.post(
                self._endpoint,
                headers=self._build_headers(),
                json=payload,
                timeout=timeout_val,
            )
        except (requests.Timeout, requests.ConnectionError) as exc:
            raise self._format_error(
                "GraphQL request failed due to network error",
                retryable=True,
            ) from exc

        # A HTTP 200 can still contain GraphQL errors
        if response.status_code != 200:
            raise self._format_error(
                f"GraphQL request failed with HTTP {response.status_code}",
                retryable=response.status_code >= 500,
            )

        try:
            body = response.json()
        except (ValueError, exception) as exc:
            raise ResponseValidationError(
                "GraphQL response contains invalid JSON"
            ) from exc

        # --- GraphQL-level error handling ---
        # GitHub may return HTTP 200 with a top-level "errors" key.
        # We must check for this even on successful HTTP responses.
        errors = body.get("errors")
        if errors:
            # Build a concise message from the first GraphQL error
            first_error = errors[0] if errors else {}
            error_message = first_error.get("message", "Unknown GraphQL error")
            # Distinguish rate-limit from permission errors when possible
            error_type = first_error.get("type")
            if error_type == "RATE_LIMITED":
                raise self._format_error(
                    f"GraphQL rate limited: {error_message}",
                    retryable=True,
                )
            # Do not silently claim success when GraphQL reported errors
            raise self._format_error(
                f"GraphQL error: {error_message}",
                retryable=False,
            )

        # Return the ``data`` portion only
        data = body.get("data")
        if data is None and errors is None:
            # Empty response with no data and no errors
            raise self._format_error(
                "GraphQL response has no 'data' field",
                retryable=False,
            )

        return data
