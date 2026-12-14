import asyncio
import sys
sys.path.insert(0, 'C:/Users/SangeethaDola/Project/ORDO/packages')
sys.path.insert(0, 'C:/Users/SangeethaDola/Project/ORDO')

from packages.data_ingestion.pipeline import run_first_page
from packages.data_ingestion.config import IngestionConfig

async def main():
    result = await run_first_page(repository_input='https://api.github.com/repos/PowerShell/PowerShell/issues')
    print('First-page result:')
    for k, v in result.items():
        print(f'  {k}: {v}')

asyncio.run(main())
