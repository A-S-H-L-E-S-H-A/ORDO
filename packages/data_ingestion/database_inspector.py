import asyncio
from packages.storage.src.ordo_storage.db.session import async_session_factory
from sqlalchemy import text


async def inspect():
    async with async_session_factory() as session:
        # Check schemas
        result = await session.execute(text(
            "SELECT schema_name FROM information_schema.schemata ORDER BY schema_name"
        ))
        print("SCHEMAS:", [r[0] for r in result])

        # Check github tables
        result = await session.execute(text(
            "SELECT table_name FROM information_schema.tables WHERE table_schema='github' ORDER BY table_name"
        ))
        print("GITHUB TABLES:", [r[0] for r in result])

        # Count rows in each table
        for table in ['repositories', 'github_users', 'issues', 'labels',
                      'issue_labels', 'issue_assignees', 'sync_runs']:
            try:
                result = await session.execute(text(
                    f"SELECT COUNT(*) FROM github.{table}"
                ))
                print(f"  github.{table}: {result.scalar()} rows")
            except Exception as e:
                print(f"  github.{table}: ERROR {e}")

        # Show sync_runs
        result = await session.execute(text(
            "SELECT id, provider, status, started_at, completed_at, summary FROM github.sync_runs ORDER BY id"
        ))
        print("SYNC_RUNS:")
        for r in result:
            print(f"  id={r[0]} provider={r[1]} status={r[2]} started={r[3]} completed={r[4]} summary={r[5]}")

        # Show repositories
        result = await session.execute(text(
            "SELECT id, github_id, full_name, owner_login FROM github.repositories"
        ))
        print("REPOSITORIES:")
        for r in result:
            print(f"  id={r[0]} github_id={r[1]} full_name={r[2]} owner={r[3]}")

        # Show issues count per repo
        result = await session.execute(text(
            "SELECT repository_id, COUNT(*) FROM github.issues GROUP BY repository_id"
        ))
        print("ISSUES BY REPO:")
        for r in result:
            print(f"  repo_id={r[0]} count={r[1]}")


asyncio.run(inspect())
