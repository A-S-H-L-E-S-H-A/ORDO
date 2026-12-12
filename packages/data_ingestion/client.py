"""Centralize GitHub REST requests with timeouts, bounded retries, and rate-limit handling.

This client must not own database persistence. It only handles HTTP transport,
response parsing, and safe error reporting.
"""

from __future__ import annotations

import json
import random
import time
from collections.abc import Mapping, Callable
from typing import Any
from urllib.parse import urlparse

import requests

from .config import IngestionConfig
from .exceptions import (
    GitHubAPIError,
    ResponseValidationError,
    RateLimitExhaustedError,
)


class GitHubClient:
    """Centralized GitHub REST API client."""

    def __init__(
        self,
        config: IngestionConfig,
        *,
        session: requests.Session | None = None,
        sleep: Callable[[float], None] = time.sleep,
        random_value: Callable[[], float] = random.random,
    ) -> None:
        self.config = config
        self.session = session or requests.Session()
        self._sleep = sleep
        self._random_value = random_value
        self.request_count = 0
        self.retry_count = 0

        # Core headers (do not expose auth headers in logs)
        self.session.headers.update(
            {
                "Accept": "application/vnd.github+json",
                "X-GitHub-Api-Version": "2022-11-28",
                "User-Agent": "ORDO-data-ingestion",
            }
        )
        if config.token:
            self.session.headers["Authorization"] = f"Bearer {config.token}"

    # ------------------------------------------------------------------
    # Internal helpers
    # ------------------------------------------------------------------

    def _backoff(self, attempt: int, headers: Mapping[str, str]) -> float:
        """Calculate sleep duration with exponential backoff + jitter.

        Honours GitHub's Retry-After header if present, otherwise uses
        exponential backoff with jitter capped by config.
        """
        retry_after = headers.get("Retry-After")
        if retry_after is not None:
            try:
                return min(max(float(retry_after), 0.0), self.config.backoff_cap_seconds)
            except ValueError:
                pass

        # GitHub primary rate-limit signal: X-RateLimit-Remaining = "0"
        remaining = headers.get("X-RateLimit-Remaining")
        reset = headers.get("X-RateLimit-Reset")
        if remaining == "0" and reset is not None:
            try:
                seconds_until_reset = max(float(reset) - time.time(), 0.0)
                return min(seconds_until_reset, self.config.backoff_cap_seconds)
            except ValueError:
                pass

        exponential = self.config.backoff_base_seconds * (2 ** attempt)
        jitter = self._random_value() * min(exponential * 0.25, 1.0)
        return min(exponential + jitter, self.config.backoff_cap_seconds)

    @staticmethod
    def _is_transient_status(status: int, headers: Mapping[str, str]) -> bool:
        """Determine if an HTTP status is retryable (transient)."""
        if status >= 500:
            return True
        if status in (408, 429):
            return True
        if status == 403 and GitHubClient._is_rate_limited(headers):
            return True
        return False

    @staticmethod
    def _is_rate_limited(headers: Mapping[str, str]) -> bool:
        """Check if a 403 response is due to primary rate limiting."""
        remaining = headers.get("X-RateLimit-Remaining")
        resource = headers.get("X-RateLimit-Resource", "").lower()
        return remaining == "0" or "rate limit" in resource

    def get_json(
        self,
        url: str,
        *,
        params: dict[str, Any] | None = None,
    ) -> tuple[Any, Mapping[str, str]]:
        """Perform a GET request with bounded retries and safe error handling.

        Returns (payload, headers) on success.
        Raises controlled exceptions on failure.
        """
        parsed_url = urlparse(url)
        parsed_base = urlparse(self.config.api_base_url)
        if parsed_url.scheme != "https" or parsed_url.netloc != parsed_base.netloc:
            raise GitHubAPIError(
                "Refusing request to an unapproved API host",
                status_code=None,
                retryable=False,
            )

        last_error: Exception | None = None
        for attempt in range(self.config.max_attempts):
            self.request_count += 1
            try:
                response = self.session.get(
                    url,
                    params=params,
                    timeout=self.config.timeout_seconds,
                )
            except (requests.Timeout, requests.ConnectionError) as exc:
                last_error = exc
                if attempt + 1 >= self.config.max_attempts:
                    raise GitHubAPIError(
                        "GitHub request failed after bounded retries",
                        retryable=True,
                    ) from None
                self.retry_count += 1
                delay = self._backoff(attempt, {})
                self._sleep(delay)
                continue

            status = response.status_code
            headers = response.headers
            transient = self._is_transient_status(status, headers)

            if status >= 400:
                if transient and attempt + 1 < self.config.max_attempts:
                    self.retry_count += 1
                    delay = self._backoff(attempt, headers)
                    self._sleep(delay)
                    continue

                # Do not include response body, URL query, or headers in error messages
                raise GitHubAPIError(
                    f"GitHub API request failed with HTTP {status}",
                    status_code=status,
                    retryable=transient,
                )

            # Parse JSON payload
            try:
                payload = response.json()
            except (ValueError, exception) as exc:
                raise ResponseValidationError(
                    "GitHub API returned invalid JSON"
                ) from None

            return payload, headers

        # Defensive fallback (the loop should either return or raise)
        raise GitHubAPIError(
            "GitHub request exhausted its retry budget", retryable=True
        ) from last_error

    # ------------------------------------------------------------------
    # Convenience helpers for common patterns
    # ------------------------------------------------------------------

    def get_with_retry(self, url: str, *, params: dict[str, Any] | None = None) -> Any:
        """GET with full retry/backoff logic; returns parsed JSON payload."""
        return self.get_json(url, params=params)[0]

    @staticmethod
    def verify_host(url: str, allowed_hosts: tuple[str, ...] | None = None) -> bool:
        """Quick host validation without raising exceptions.

        :param url: URL to validate.
        :param allowed_hosts: tuple of allowed hostnames (default: api.github.com).
        :return: True if the URL's host is approved.
        """
        if allowed_hosts is None:
            allowed_hosts = {"api.github.com"}
        parsed = urlparse(url)
        return parsed.hostname in allowed_hosts
