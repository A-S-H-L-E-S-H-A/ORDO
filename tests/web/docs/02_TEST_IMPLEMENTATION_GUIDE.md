# ORDO — Test Implementation Guide for OpenCode

## 1. First inspect, then choose exact setup

Inspect `apps/web/package.json`, all lockfiles, `vite.config.ts`, TypeScript configuration, Node/npm versions, and any existing test setup.

The supplied ORDO archive uses:
- React + TypeScript + Vite.
- React Router.
- TanStack Query.
- Existing scripts: `dev`, `build`, `preview`, `typecheck`.
- No Vitest/RTL/Playwright test dependencies in the supplied package manifest.

The project roadmap specifies Vitest + React Testing Library + user-event and Playwright. Follow that unless the current repository has already adopted a compatible alternative.

## 2. Proposed directory structure

Create only what is needed, preserving existing tests and fixtures.

```text
tests/
├── test_lexical_search.py          # Existing Python test; preserve
└── web/
    ├── setup.ts
    ├── unit/
    │   ├── formatters.test.ts
    │   ├── mappings.test.ts
    │   ├── validation.test.ts
    │   └── pagination.test.ts
    ├── components/
    │   ├── ThemeToggle.test.tsx
    │   ├── MetricCard.test.tsx
    │   ├── IssueCard.test.tsx
    │   ├── Pagination.test.tsx
    │   └── Navigation.test.tsx
    ├── pages/
    │   ├── DashboardPage.test.tsx
    │   ├── ActionableIssuesPage.test.tsx
    │   ├── ClosableIssuesPage.test.tsx
    │   ├── ContactPage.test.tsx
    │   └── NotFoundPage.test.tsx
    ├── services/
    │   ├── apiClient.test.ts
    │   ├── issuesService.test.ts
    │   └── contactService.test.ts
    ├── fixtures/
    │   └── syntheticIssues.ts
    └── e2e/
        ├── dashboard.spec.ts
        ├── issue-workflows.spec.ts
        ├── contact.spec.ts
        └── navigation-theme.spec.ts
```

This is a proposed layout. Do not create empty files for every entry. Create files only when a corresponding real production module/component exists and is testable.

## 3. Dependency proposal

If there is no existing compatible test framework, propose these development dependencies:

```bash
npm install -D vitest jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom
```

Playwright can be introduced as a separate approved step:

```bash
npm install -D @playwright/test
npx playwright install
```

Do not execute installation until the audit and user approval. Use the project's existing npm/pnpm/yarn convention. If npm is confirmed and the repository has no lockfile, explain the lockfile implications before creating one.

## 4. Vitest configuration approach

Prefer extending the existing Vite configuration rather than creating conflicting config files. A proposed configuration shape is:

```ts
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['../../tests/web/setup.ts'],
    include: ['../../tests/web/**/*.{test,spec}.{ts,tsx}'],
    restoreMocks: true,
    clearMocks: true,
  },
})
```

**Important:** OpenCode must validate relative paths from the actual config location and actual Vitest version. Do not copy this blindly. If a separate `vitest.config.ts` is cleaner, explain why and avoid duplicated Vite configuration.

Example setup file:

```ts
import '@testing-library/jest-dom/vitest'
```

Add package scripts only after verifying the correct command and config:

```json
{
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest",
    "test:coverage": "vitest run --coverage"
  }
}
```

Coverage provider may require an additional package. Install only if coverage reporting is requested and approved.

## 5. React Testing Library conventions

- Query by role and accessible name first: `getByRole`, `findByRole`, `getByLabelText`.
- Use `userEvent.setup()` for realistic interactions.
- Prefer visible behavior over component implementation details.
- Avoid large snapshots and snapshots as the only assertion.
- Wrap components in the actual providers/router they require.
- Use deterministic mock data.
- Reset mocks between tests.
- Do not rely on execution order or shared mutable fixtures.

Example pattern (adapt to real components):

```tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

describe('example interaction', () => {
  it('responds to a user action', async () => {
    const user = userEvent.setup()
    const onAction = vi.fn()

    // Render the real production component with its actual required props.
    // render(<RealComponent onAction={onAction} />)

    // await user.click(screen.getByRole('button', { name: /action/i }))
    // expect(onAction).toHaveBeenCalledTimes(1)
  })
})
```

Do not leave placeholder assertions or commented-out pseudo-tests in the final suite.

## 6. Service/API testing conventions

- Mock `globalThis.fetch` or inject the transport if the existing client supports injection.
- Restore the original implementation after every test.
- Assert URL, method, headers, body and response handling.
- Cover success, non-success, malformed JSON and abort behavior only where the actual client supports them.
- Verify mock mode does not call `fetch`.
- Verify live mode calls the API client with the existing endpoint constants.
- Never call a real production endpoint.
- Never invent an endpoint to complete a test.

## 7. Playwright conventions

Keep Playwright tests under `tests/web/e2e/`. Keep its configuration and generated reports in the approved test boundary or an explicitly approved QA output folder.

- Use the app's mock mode.
- Start Vite using Playwright's `webServer` only if it is stable in the current repository.
- Use deterministic fixture data.
- Prefer role/name selectors.
- Avoid fixed sleeps; wait for visible state or network-idle only where appropriate.
- Use desktop and mobile projects only if the local environment can run them.
- Keep E2E suite small and focused on critical user journeys.
- Do not claim cross-browser coverage unless those browsers were actually installed and executed.

## 8. Suggested command sequence

From `apps/web/` (adjust if package manager/config differs):

```powershell
npm run typecheck
npm test
npm run build
```

If Playwright is configured:

```powershell
npx playwright test
```

From repository root, preserve and run existing Python tests:

```powershell
python -m unittest discover -s tests -v
```

Use the actual test runner configured by the project. Do not run `pytest` unless it is installed and the repository uses it.

## 9. Failure diagnosis

For each failure capture:
- Test ID and full test name.
- Exact command.
- Exit code.
- Relevant sanitized output.
- Environment/runtime version.
- Whether it reproduces in isolation.
- Classification: app defect, test defect, environment, configuration, dependency, external service or contract mismatch.
- Proposed fix and owner approval, if needed.

Do not hide errors with broad `try/catch`, empty assertions, forced skips, or weakened expectations.
