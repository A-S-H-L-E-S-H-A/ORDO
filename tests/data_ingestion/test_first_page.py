
import pytest

from packages.data_ingestion.pipeline import run_first_page


@pytest.mark.asyncio
async def test_run_first_page():
    result = await run_first_page(
        repository_input="https://api.github.com/repos/PowerShell/PowerShell/issues"
    )

    assert result is not None
    assert isinstance(result, dict)
