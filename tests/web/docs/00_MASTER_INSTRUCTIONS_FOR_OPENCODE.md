# ORDO QA Automation — Master Instructions for OpenCode

## Mission

Work inside the existing ORDO repository to complete a reliable, maintainable frontend QA test suite. Inspect the current code first, create the tests in the correct location, execute the tests, fix only defects demonstrated by evidence, and produce an accurate QA report.

The task is **testing the existing ORDO application**, not redesigning it, rebuilding it, implementing a backend, or changing unrelated phases.

## 1. Mandatory first action: repository audit

Before creating or modifying any file, inspect:

- `AGENTS.md` and `README.md` if present.
- `apps/md_files/development_phases.md`.
- `apps/md_files/progress_tracker.md`.
- `Phase12_Handover_Report.md`, if present.
- `docs/04 - Security, testing and reliability MD files/02 - ORDO_QA_Test_Automation_Engineer_Blueprint.md`, if present.
- `git status --short --branch`.
- `git branch --show-current`.
- `git log -5 --oneline`.
- Full relevant tree under `apps/web/src/`, `apps/web/`, `tests/`, and existing QA docs.
- `apps/web/package.json`, lockfiles, `vite.config.ts`, TypeScript configs, environment examples, and existing test configuration.
- Existing pages, components, hooks, utilities, API client, services, mocks, types, routing and theme implementation.

Do not assume the archive's historical status is still current. The user's statement that implementation phases are complete is a request/context, not proof that every acceptance criterion is currently satisfied. Verify the actual working tree.

### Audit output

Before implementation, present a concise audit containing:

1. Repository root, branch, clean/dirty status.
2. Existing test files and test tooling.
3. Existing package manager and lockfile.
4. Relevant application modules and their actual paths.
5. Existing scripts and baseline results.
6. Confirmed mock-mode configuration and existing API contract status.
7. Proposed test folder structure.
8. Files that need changes and why.
9. Dependencies that need installation.
10. Risks, blockers, and questions requiring approval.

**Stop after the audit and dependency proposal. Do not install packages or edit files until the user approves the plan.**

## 2. Non-negotiable ownership boundaries

Application source/configuration changes:
- `apps/web/`

Frontend tests, fixtures, Playwright configuration and test-only support:
- `tests/web/`

QA documentation:
- Prefer `docs/qa/` if that convention exists; otherwise propose a location and ask before creating a new documentation root.

Progress tracking:
- Update the existing `apps/md_files/progress_tracker.md` without replacing its template or unrelated historical content.

Do not modify without explicit approval:
- Root package/configuration files.
- Backend, database, migrations, shared packages or other teams' folders.
- Root `.gitignore`.
- Existing UI design, page layouts, business logic, API route definitions or mock fixtures except when a test proves a defect and the owner approves the fix.
- Existing unrelated documentation.

Do not delete, rename, reset, reformat wholesale, or overwrite user changes. Never run destructive Git commands.

## 3. Contract and safety rules

- The frontend is a presentation/interaction layer. It must not implement GitHub ingestion, database access, ML classification, root-cause analysis, issue ranking, or automatic issue closure.
- Do not invent FastAPI endpoints, request/response schemas, authentication behavior, or backend capabilities.
- The supplied Phase 12 handover says no verified FastAPI/OpenAPI implementation was found. Re-check the current repository. If still absent, test mock mode and isolated API-client behavior only; mark live API integration tests as blocked/not applicable.
- Never use production credentials, real GitHub tokens, real user data, or secrets in tests.
- Do not print `.env` contents or tokens in logs.
- Use synthetic fixtures and deterministic mocks.
- Tests must not make uncontrolled network calls.
- Never make tests pass by weakening assertions, skipping meaningful tests, or changing application behavior without evidence.
- Keep issue closure a human-reviewed action. No test should trigger automatic closure.

## 4. Required testing approach

Follow the repository's approved stack and existing conventions. If no compatible setup exists, propose:

- Vitest for TypeScript unit tests.
- React Testing Library for React component tests.
- `@testing-library/user-event` for user interactions.
- `@testing-library/jest-dom` for DOM assertions.
- `jsdom` as the component-test environment.
- Playwright for real-browser E2E tests.

Do not add Cypress, Jest, Selenium, or a second overlapping framework unless the user approves a justified exception.

Use package-manager and lockfile conventions already in the repository. If no lockfile exists, follow the current `apps/web/README.md` and ask before introducing a new package manager or lockfile policy.

## 5. Implementation sequence

Execute one stage at a time. After each stage, summarize files changed and test results.

### Stage A — baseline
- Run the existing frontend typecheck and build.
- Run existing Python tests from the repository root.
- Record exact commands, exit codes and output summaries.
- Do not attribute environment failures to application defects.

### Stage B — test infrastructure
- Add approved test dependencies.
- Add Vitest configuration compatible with the existing Vite config.
- Add test setup for jest-dom.
- Add package scripts such as `test`, `test:watch`, and `test:coverage` only if supported.
- Configure test discovery under `tests/web/`.
- Keep Playwright configuration separate from Vitest if needed.
- Do not move existing tests without approval.

### Stage C — unit tests
Implement tests for existing production utilities and pure functions:
- Date and number formatters.
- Priority/status mappings.
- Repository URL validation.
- Contact form validation.
- API error parsing.
- Score display and nullable-value rules.
- Pagination boundaries and filtering logic, where those are actual exported helpers.

First locate each real implementation. If a listed utility does not exist, report it as absent; do not invent a production function solely to satisfy a test list.

### Stage D — component/page tests
Test existing real components and pages:
- Theme toggle and persistence.
- Metric card and issue card.
- Pagination, search and filters.
- Loading, empty and error states.
- Navigation menu.
- Dashboard.
- Actionable issue list and detail.
- Closable issue list and detail.
- Related solved issues.
- Contact form.
- Not-found page.

Use accessible roles, labels and user-visible behavior. Avoid brittle snapshots and implementation-detail assertions.

### Stage E — service/API-client tests
Test the actual existing API client and service layer:
- Correct URL, HTTP method, headers and request body.
- Successful payload parsing.
- Empty results and validation errors.
- HTTP errors and safe user-facing messages.
- Timeout/abort behavior, if implemented.
- Malformed JSON and invalid response handling.
- Mock mode selection when `VITE_USE_MOCK_DATA=true`.

Mock `fetch` and other external boundaries. Do not call a real backend. If the service behavior does not support a scenario, report the gap instead of assuming it does.

### Stage F — E2E browser tests
Use Playwright for a small set of representative user journeys, preferably in mock mode:
1. Dashboard loads without a live FastAPI backend.
2. Global navigation works.
3. Actionable issue list filters and opens an issue detail.
4. Closable issue list filters and opens detail.
5. Related solved issue route works.
6. Contact form validation and demo submission work.
7. Theme persists after refresh.
8. Mobile navigation works.
9. Unknown route shows the not-found page.
10. No issue is closed automatically.

Use deterministic test data and stable accessible selectors. Do not assert backend integration that is not implemented.

### Stage G — quality checks
- TypeScript typecheck.
- Unit/component tests.
- Service tests.
- E2E tests.
- Production build.
- Responsive checks at representative widths.
- Keyboard/focus and accessible-name checks.
- Security-oriented checks for safe external links, no secret leakage, no unsafe HTML rendering and safe errors.
- Coverage report if configured.

Do not claim automated accessibility/security certification from a few tests. State exactly what was checked.

### Stage H — report and tracker
Create or update:
- QA test plan/case catalogue.
- Test execution report with actual evidence.
- Defect log for real failures.
- Existing progress tracker, preserving its format.
- Phase 12 handover report, if this is the established project artifact.

Record passing, failing, blocked, skipped and not-applicable separately. A test is PASS only if it was executed successfully.

## 6. Defect handling

When a test fails:

1. Re-run the single failing test.
2. Read the relevant production code and test output.
3. Classify the cause:
   - Application defect.
   - Incorrect test expectation.
   - Environment/dependency issue.
   - Configuration issue.
   - External dependency issue.
   - Contract mismatch.
4. Do not modify application code for an environment issue.
5. For a real application defect, explain the proposed minimal fix and affected ownership area.
6. Ask before changing business logic, API contracts, visual design, shared code or files outside the approved boundaries.
7. Add a regression test for an approved fix.
8. Re-run the failing test and relevant regression suite.

## 7. Completion criteria

Do not claim QA is complete until:

- [ ] Test infrastructure is reproducible from documented commands.
- [ ] Unit tests cover implemented utility behavior.
- [ ] Component/page tests cover agreed critical UI behaviors.
- [ ] Service tests cover implemented frontend service contracts.
- [ ] E2E tests cover agreed critical user journeys, or limitations are explicitly documented.
- [ ] Typecheck passes.
- [ ] Production build passes.
- [ ] Existing Python tests still pass, or pre-existing failures are documented.
- [ ] No uncontrolled external network calls are made by tests.
- [ ] No secrets or real credentials are exposed.
- [ ] Coverage is reported honestly; no invented threshold.
- [ ] Git diff contains only approved files.
- [ ] Test execution report and progress tracker reflect actual results.
- [ ] Remaining blockers and untested areas are explicit.

## 8. Final response format

At the end, report:

1. Summary of test infrastructure.
2. Files created and modified.
3. Test counts: passed, failed, blocked, skipped, not applicable.
4. Exact commands executed.
5. Typecheck/build results.
6. Coverage result and command, if generated.
7. Defects found and fixes made.
8. Remaining risks/blockers.
9. Confirmation that Git changes were not committed or pushed.
10. Exact next action for the user.

Never say “all tests passed” unless every required test was actually run and passed. Never say “all phases completed” based only on a tracker label.
