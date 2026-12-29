# ORDO — Test Execution, Defect Reporting and Progress Tracker Guide

## 1. Execution order

Run tests in this order so failures are easy to isolate:

1. Repository and environment audit.
2. Existing baseline commands.
3. TypeScript typecheck.
4. Unit tests.
5. Component/page tests.
6. Service/API-client tests.
7. Production build.
8. Playwright E2E tests.
9. Python regression tests.
10. Responsive, accessibility and security checks.
11. Git diff and final documentation review.

Run from the documented working directories. Record exact commands.

## 2. Execution report template

Create/update a report such as `docs/qa/TEST_EXECUTION_REPORT.md` only after confirming the documentation location.

```md
# ORDO QA Test Execution Report

- Date:
- Branch:
- Commit:
- Repository status before test:
- Node version:
- npm version:
- Python version:
- Test environment:
- Mock mode:

## Summary

| Status | Count |
|---|---:|
| PASS | |
| FAIL | |
| BLOCKED | |
| SKIPPED | |
| NOT APPLICABLE | |
| NOT RUN | |

## Commands and results

| Command | Working directory | Exit code | Result | Evidence |
|---|---|---:|---|---|
| `npm run typecheck` | `apps/web/` | | | |
| `npm test` | `apps/web/` | | | |
| `npm run build` | `apps/web/` | | | |
| `npx playwright test` | repository-specific | | | |
| `python -m unittest discover -s tests -v` | repository root | | | |

## Test case results

| Test ID | Result | Evidence / failure reason |
|---|---|---|

## Defects

| Defect ID | Severity | Description | Reproduction | Owner | Status |
|---|---|---|---|---|---|

## Coverage

- Coverage command:
- Statements:
- Branches:
- Functions:
- Lines:
- Important uncovered behavior:

## Blockers and limitations

## Files created

## Files modified

## Security and data-safety checks

## Final assessment

## Next action
```

Do not fill results before execution. Do not use sample percentages or invented counts.

## 3. Defect severity guide

| Severity | Meaning |
|---|---|
| Critical | Security exposure, data loss, or critical workflow unusable |
| High | Major user journey broken with no reasonable workaround |
| Medium | Important feature broken or incorrect but workaround exists |
| Low | Minor visual, wording or low-impact behavior issue |

Use the project's existing severity convention if one exists.

## 4. Progress tracker update rules

Update `apps/md_files/progress_tracker.md` in its existing structure. Do not replace the entire tracker.

Record:
- Current phase and feature.
- Verified completion percentage.
- Tasks completed and incomplete.
- Files created/modified.
- Exact commands and results.
- Test case totals.
- Defects and blockers.
- Decisions and approvals.
- Next action and handoff.

### Phase 12 status rule

The supplied archive's Phase 12 handover historically says testing infrastructure was absent and Phase 12 was in progress. The current local repository may have changed since that archive. Inspect it first.

Mark Phase 12 complete only after the current Phase 12 acceptance criteria are met and the evidence is recorded. If browser testing is blocked, do not mark the entire phase complete unless the project owner explicitly accepts the limitation and the tracker records that decision.

## 5. Git review before completion

Run:

```powershell
git status --short
git diff --stat
git diff --check
git diff
```

Confirm:
- Only approved paths changed.
- No secrets, `.env`, build output, coverage output or test artifacts were accidentally staged.
- No application behavior was changed without an approved defect.
- Existing user modifications remain intact.
- No commit or push was made unless explicitly requested.

Do not stage, commit or push automatically.

## 6. Final handover response template

```md
# ORDO QA Handover

## Outcome
- QA status:
- Test infrastructure:
- Mock/live API scope:

## Results
- Passed:
- Failed:
- Blocked:
- Skipped:
- Not applicable:
- Not run:

## Verification
- Typecheck:
- Unit/component:
- Service:
- E2E:
- Build:
- Python regression:
- Coverage:

## Defects fixed
- ...

## Known limitations
- ...

## Files created/modified
- ...

## Git status
- Branch:
- Working tree:
- Commit/push:

## Next action
- ...
```

Use actual values only.
