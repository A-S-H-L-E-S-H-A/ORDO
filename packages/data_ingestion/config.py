"""Configuration and settings for GitHub data ingestion."""

from __future__ import annotations

import os
import re
from dataclasses import dataclass
from urllib.parse import urlparse


_REPOSITORY_PATTERN = re.compile(r"^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$")


class ConfigurationError(ValueError):
    """Raised when required ingestion configuration is invalid."""


@dataclass(frozen=True)
class IngestionConfig:
    """Configuration for GitHub issue ingestion."""

    repository: str
    api_base_url: str = "https://api.github.com"
    token: str | None = None
    timeout_seconds: float = 15.0
    max_pages: int = 10
    per_page: int = 100
    max_attempts: int = 3
    backoff_base_seconds: float = 0.5
    backoff_cap_seconds: float = 8.0

    def __post_init__(self) -> None:
        # Validate repository format
        repository = self.repository.strip()
        if not _REPOSITORY_PATTERN.fullmatch(repository):
            raise ConfigurationError(
                "repository must use the approved 'owner/name' format"
            )
        object.__setattr__(self, "repository", repository)

        # Validate API base URL
        parsed = urlparse(self.api_base_url)
        if parsed.scheme != "https" or not parsed.netloc:
            raise ConfigurationError("api_base_url must be a valid HTTPS URL")
        if parsed.username or parsed.password:
            raise ConfigurationError("api_base_url must not contain credentials")
        if parsed.query or parsed.fragment:
            raise ConfigurationError(
                "api_base_url must not contain a query or fragment"
            )
        object.__setattr__(self, "api_base_url", self.api_base_url.rstrip("/"))

        # Validate token (optional, must be string if provided)
        if self.token is not None and not isinstance(self.token, str):
            raise ConfigurationError("token must be a string if provided")

        # Validate numeric fields
        if self.timeout_seconds <= 0:
            raise ConfigurationError("timeout_seconds must be greater than zero")
        if self.max_pages < 1:
            raise ConfigurationError("max_pages must be at least 1")
        if not 1 <= self.per_page <= 100:
            raise ConfigurationError("per_page must be between 1 and 100")
        if self.max_attempts < 1:
            raise ConfigurationError("max_attempts must be at least 1")
        if self.backoff_base_seconds < 0 or self.backoff_cap_seconds < 0:
            raise ConfigurationError("backoff values cannot be negative")

    @classmethod
    def from_env(cls) -> "IngestionConfig":
        """Create config from environment variables."""
        repository = os.getenv("ORDO_GITHUB_REPOSITORY", "").strip()
        if not repository:
            raise ConfigurationError(
                "ORDO_GITHUB_REPOSITORY is required; set it using the "
                "approved configuration mechanism"
            )

        def read_float(name: str, default: float) -> float:
            raw = os.getenv(name)
            if raw is None:
                return default
            try:
                return float(raw)
            except ValueError as exc:
                raise ConfigurationError(f"{name} must be numeric") from exc

        def read_int(name: str, default: int) -> int:
            raw = os.getenv(name)
            if raw is None:
                return default
            try:
                return int(raw)
            except ValueError as exc:
                raise ConfigurationError(f"{name} must be an integer") from exc

        return cls(
            repository=repository,
            api_base_url=os.getenv(
                "ORDO_GITHUB_API_BASE_URL", "https://api.github.com"
            ),
            token=os.getenv("GITHUB_TOKEN") or None,
            timeout_seconds=read_float("ORDO_GITHUB_TIMEOUT_SECONDS", 15.0),
            max_pages=read_int("ORDO_GITHUB_MAX_PAGES", 10),
            per_page=read_int("ORDO_GITHUB_PER_PAGE", 100),
            max_attempts=read_int("ORDO_GITHUB_MAX_ATTEMPTS", 3),
            backoff_base_seconds=read_float(
                "ORDO_GITHUB_BACKOFF_BASE_SECONDS", 0.5
            ),
            backoff_cap_seconds=read_float(
                "ORDO_GITHUB_BACKOFF_CAP_SECONDS", 8.0
            ),
        )


# Example usage (commented out for import-safe design):
#
# if __name__ == "__main__":
#     try:
#         config = IngestionConfig.from_env()
#         print(f"Configuration OK: {config.repository}")
#     except ConfigurationError as exc:
#         print(f"Configuration error: {exc}")
#         raise
