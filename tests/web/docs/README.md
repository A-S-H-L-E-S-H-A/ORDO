# ORDO — OpenCode QA Instructions

These Markdown files are instructions for OpenCode to inspect the real ORDO repository, implement the approved frontend test infrastructure, write test cases, execute them, fix verified defects, and document the actual results.

## Files

1. `00_MASTER_INSTRUCTIONS_FOR_OPENCODE.md` — paste this first into OpenCode. It defines the guardrails, workflow, and stop conditions.
2. `01_QA_TEST_PLAN_AND_TEST_CASES.md` — the test scope and detailed acceptance scenarios.
3. `02_TEST_IMPLEMENTATION_GUIDE.md` — expected test architecture, tooling, commands, and implementation guidance.
4. `03_EXECUTION_REPORT_AND_PROGRESS_TRACKER_GUIDE.md` — how to run tests, record evidence, report defects, and update ORDO tracking documents.

## How to use

1. Open the actual ORDO repository folder in OpenCode.
2. Copy these four files into a temporary `docs/qa-opencode-instructions/` folder in ORDO, or keep them open as reference files.
3. Give OpenCode the complete contents of `00_MASTER_INSTRUCTIONS_FOR_OPENCODE.md`.
4. Ask it to follow the sequence in that file. Do not ask it to implement everything blindly in one large change.
5. Review its audit and proposed dependency changes before allowing implementation.
6. Run the final commands locally and inspect the Git diff before committing.

## Important repository-specific facts from the supplied ORDO archive

- Frontend application: `apps/web/`
- Frontend test ownership boundary: `tests/web/`
- Existing Python test: `tests/test_lexical_search.py`
- Frontend stack: React, TypeScript, Vite, React Router, TanStack Query.
- Existing frontend scripts in the supplied archive: `dev`, `build`, `preview`, `typecheck`.
- Existing frontend test dependencies/configuration were not present in the supplied `apps/web/package.json`.
- The project roadmap names Vitest + React Testing Library + user-event for unit/component testing and Playwright for browser E2E testing.
- `VITE_USE_MOCK_DATA=true` is the intended frontend mock mode.
- The supplied Phase 12 handover says the FastAPI backend/OpenAPI contract was not verified. Do not invent backend endpoints or treat proposed blueprint endpoints as implemented contracts.
- The supplied tracker and handover have historical status differences. OpenCode must inspect the current working tree and reconcile only from evidence. Do not overwrite newer local work with archive-era statuses.

These facts are a starting point, not a substitute for inspecting the current local repository.
