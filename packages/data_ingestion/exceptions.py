"""Typed exceptions for ORDO data ingestion.

All exceptions are designed to be safe: they expose status/category information
without embedding credentials, raw response bodies, or tokens.
"""


class IngestionError(Exception):
    """Base class for controlled data-ingestion failures."""


class ConfigurationError(IngestionError):
    """Raised when required ingestion configuration is invalid."""

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.category = "configuration"


class GitHubAPIError(IngestionError):
    """Raised when a GitHub API request cannot be completed safely."""

    def __init__(
        self,
        message: str,
        *,
        status_code: int | None = None,
        retryable: bool = False,
    ) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.retryable = retryable
        self.category = "github_api"


class ResponseValidationError(IngestionError):
    """Raised when an API response violates the expected response shape."""


class RecordValidationError(IngestionError):
    """Raised when a single record violates the agreed contract."""

    def __init__(
        self,
        message: str,
        *,
        field: str | None = None,
    ) -> None:
        super().__init__(message)
        self.field = field
        self.category = "record_validation"


class RateLimitExhaustedError(IngestionError):
    """Raised when the retry budget for rate limits is exhausted."""

    def __init__(self, reset_after_seconds: float | None = None) -> None:
        super().__init__("GitHub rate limit exhausted")
        self.reset_after_seconds = reset_after_seconds
        self.category = "rate_limit"


class PersistenceError(IngestionError):
    """Raised when database persistence fails."""

    def __init__(
        self,
        message: str,
        *,
        operation: str | None = None,
        table: str | None = None,
    ) -> None:
        super().__init__(message)
        self.operation = operation
        self.table = table
        self.category = "persistence"


class SchemaMismatchError(IngestionError):
    """Raised when the live database schema does not match expectations."""

    def __init__(
        self,
        message: str,
        *,
        missing_column: str | None = None,
        table: str | None = None,
    ) -> None:
        super().__init__(message)
        self.missing_column = missing_column
        self.table = table
        self.category = "schema_mismatch"


class IdempotencyError(IngestionError):
    """Raised when idempotency cannot be guaranteed by the schema."""

    def __init__(
        self,
        message: str,
        *,
        entity: str,
        reason: str,
    ) -> None:
        super().__init__(message)
        self.entity = entity
        self.reason = reason
        self.category = "idempotency"


__all__ = [
    "IngestionError",
    "ConfigurationError",
    "GitHubAPIError",
    "ResponseValidationError",
    "RecordValidationError",
    "RateLimitExhaustedError",
    "PersistenceError",
    "SchemaMismatchError",
    "IdempotencyError",
]
