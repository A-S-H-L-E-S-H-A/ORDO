# ORDO React + TypeScript Frontend Engineer Implementation Blueprint

**Project:** ORDO — AI-powered GitHub Issue Intelligence Platform  
**Role:** React + TypeScript Frontend Engineer  
**Target file:** `docs/03 - Backend, frontend and integration MD files/02 - ORDO_Streamlit_Frontend_Engineer_Blueprint.md`  
**Status:** Frontend implementation blueprint; repository-specific details must be verified before coding.

> **Technology decision:** Replace the Streamlit frontend with a React + TypeScript single-page application built with Vite. Do not implement new Streamlit pages, components, dependencies, or workflows. The legacy filename is retained here so this document can replace the existing file without silently changing references to it. A separate documentation cleanup may rename the file after checking references across the repository.

---

## 1. Purpose and implementation goal

Build a complete, maintainable, responsive frontend for **ORDO**, an AI-powered GitHub Issue Intelligence Platform.

The frontend is responsible for presenting repository information and backend-generated issue intelligence in a clear, evidence-oriented interface. It must allow users to:

- Submit or select a GitHub repository using the approved repository workflow.
- View repository and issue-ingestion status.
- Understand repository-level issue metrics.
- Browse issues that need attention.
- Review issues that may be candidates for closure.
- Inspect issue analysis, code evidence, related solved issues, and contributor recommendations when the backend supplies them.
- Understand why ORDO generated a recommendation.
- Submit a contact message through the approved contact API.
- Switch between light and dark themes.
- Use the application on desktop, tablet, and mobile.

The frontend is a presentation and interaction layer. It must not independently implement GitHub ingestion, code retrieval, ML classification, root-cause analysis, issue ranking, or issue closure.

### 1.1 Required outcome

The deliverable is a cohesive application, not a dashboard mockup or disconnected page samples. It must include:

- React + TypeScript + Vite.
- Strict TypeScript checking.
- Client-side routing.
- Reusable layout and UI components.
- A dedicated typed API layer.
- Mock data mode for development without a running backend.
- Real API mode using confirmed FastAPI contracts only.
- Complete loading, empty, error, pending, processing, and failed states.
- Functional search, filtering, sorting, pagination, navigation, and forms where applicable.
- Persistent light/dark theme.
- Unit, component, integration, and browser tests.
- Setup, run, build, and test documentation.

Do not stop after creating the project scaffold or a dashboard shell.

---

## 2. Ownership boundaries and repository safety

### 2.1 Permitted write locations

All frontend application files must be created or modified only in:

```text
apps/
└── web/

tests/
└── web/
```

Ownership rules:

1. Application source, styles, assets, package manifest, Vite configuration, TypeScript configuration, environment examples, and frontend README belong in `apps/web/`.
2. Frontend tests, test fixtures, and Playwright configuration belong in `tests/web/`.
3. Do not create or modify a root `package.json`, root `tsconfig.json`, root Vite configuration, shared packages, backend files, database files, migrations, or files owned by another team.
4. Do not move or rename existing files without approval from the Team Lead and the owning role.
5. Inspect the repository tree, Git status, active branch, and existing frontend files before coding.
6. Preserve existing implementation and user changes. Never replace an existing file simply because a blueprint proposes a different structure.
7. If the current repository uses a workspace/package manager or an existing test setup, inspect and follow it where compatible with the approved boundaries. Do not introduce conflicting package managers or duplicate root configuration.
8. If a required change falls outside `apps/web/` or `tests/web/`, stop and request approval from the owning role instead of making the change.
9. The final handover must list every created and modified file and confirm that the ownership boundaries were respected.

### 2.2 Pre-implementation inspection

Before editing:

```bash
git status --short
git branch --show-current
git log -5 --oneline
```

Inspect the actual repository tree, especially:

```text
apps/
tests/
docs/
```

Also inspect:

- Existing `apps/web/` files, if present.
- Existing `tests/web/` files, if present.
- Existing lockfiles and package manager.
- Existing lint, typecheck, build, and test commands.
- FastAPI OpenAPI documentation or the API contract blueprint.
- The approved UI/UX reference images.
- The current branch and role ownership rules.

Record existing work and any conflicts before changing files. A proposed folder tree in this document is not evidence that the folders already exist.

---

## 3. Technology stack

Use the following stack unless the repository already has an approved compatible choice:

| Area | Technology | Responsibility |
|---|---|---|
| UI | React | Component-based interface |
| Language | TypeScript, strict mode | Type safety |
| Build/dev server | Vite | Local development and production build |
| Routing | React Router | Client-side navigation |
| Server state | TanStack Query | Fetching, caching, loading and error state |
| HTTP | Native `fetch` | Backend communication |
| Icons | Lucide React | Consistent interface icons |
| Styling | Plain CSS/CSS Modules + CSS custom properties | Design system and themes |
| Runtime validation | Zod | Validate external API payloads where useful |
| Unit/component tests | Vitest + React Testing Library | Component and service tests |
| User interactions in tests | `@testing-library/user-event` | Realistic interaction testing |
| Browser tests | Playwright | End-to-end workflows |

Engineering rules:

- Use `.tsx` for React components and `.ts` for TypeScript modules.
- Do not use JavaScript-only application files.
- Do not use Streamlit.
- Do not add Axios unless a concrete technical requirement justifies it.
- Avoid a large component library that prevents matching the supplied UI references.
- Use compatible stable dependency versions and commit the lockfile inside `apps/web/`.
- Do not install dependencies before inspecting the repository's existing package manager and dependency policy.
- Do not put backend secrets, GitHub tokens, database credentials, or LLM credentials in frontend environment variables.

---

## 4. Product design and visual direction

### 4.1 Product identity

- **Name:** ORDO
- **Description:** AI-powered GitHub Issue Intelligence Platform.
- **Audience:** Repository maintainers and contributors who need to understand issue urgency, investigate likely causes, find relevant code, and make evidence-informed decisions.

### 4.2 Design references

Use the supplied UI/UX reference images as the source of truth for page composition and information hierarchy:

- `01 - Dashboard.png`
- `02 - A - Actionable Issues Dashboard.png`
- `02 - B - ORDO Issue Detail View - actionable.png`
- `03 - A - Closable Issues Dashboard.png`
- `03 - B - ORDO Issue Detail View - closable.png`
- `04 - ORDO About Page Wireframe.png`
- `05 - Contact us.png`

Do not replace these layouts with a generic admin dashboard. Preserve the intended sections, navigation, cards, lists, issue-detail information, and actions. Improve spacing, typography, accessibility, and responsive behavior without changing the approved workflows.

If the reference images are not available in the working repository or agent context, report that limitation and request them. Do not claim pixel-level matching without inspecting them.

### 4.3 Visual principles

Use a restrained developer-focused visual language inspired by GitHub Primer, without copying GitHub branding.

- Compact, information-rich layout.
- Light surfaces in light mode and deep charcoal surfaces in dark mode.
- Thin borders and restrained shadows.
- Consistent spacing and alignment.
- Readable typography and line lengths.
- Blue for primary actions and links.
- Green for success, amber for warnings/medium priority, and red for critical/high-risk states.
- Avoid excessive gradients, glassmorphism, oversized rounded cards, and decorative charts that do not support a real workflow.
- Provide hover, focus, active, disabled, loading, and error states.
- Use a centered responsive content area with a sensible maximum width.
- Keep issue metadata and evidence easy to scan.

### 4.4 Suggested theme tokens

Treat these as starting values. Verify contrast and adjust if necessary.

```css
:root {
  color-scheme: light;
  --color-canvas: #ffffff;
  --color-canvas-subtle: #f6f8fa;
  --color-canvas-inset: #eff2f5;
  --color-border: #d1d9e0;
  --color-border-muted: #e5e9ed;
  --color-text: #1f2328;
  --color-text-muted: #656d76;
  --color-text-subtle: #818b98;
  --color-accent: #0969da;
  --color-accent-hover: #0550ae;
  --color-success: #1a7f37;
  --color-warning: #9a6700;
  --color-danger: #cf222e;
  --color-header: #25292e;
  --color-header-text: #ffffff;
  --color-focus: #0969da;
  --shadow-small: 0 1px 0 rgba(31, 35, 40, 0.04);
  --radius-small: 6px;
  --radius-medium: 8px;
  --radius-large: 12px;
}

[data-theme="dark"] {
  color-scheme: dark;
  --color-canvas: #0d1117;
  --color-canvas-subtle: #161b22;
  --color-canvas-inset: #010409;
  --color-border: #30363d;
  --color-border-muted: #21262d;
  --color-text: #e6edf3;
  --color-text-muted: #8b949e;
  --color-text-subtle: #6e7681;
  --color-accent: #2f81f7;
  --color-accent-hover: #58a6ff;
  --color-success: #3fb950;
  --color-warning: #d29922;
  --color-danger: #f85149;
  --color-header: #010409;
  --color-header-text: #f0f6fc;
  --color-focus: #58a6ff;
  --shadow-small: 0 1px 0 rgba(1, 4, 9, 0.3);
}
```

Every component must use theme variables rather than hard-coded light-only colors.

---

## 5. Mandatory light/dark theme

Implement a real theme system, not a decorative button.

### 5.1 Behavior

1. Show a theme toggle in the global header on every route.
2. Switch themes immediately without a page reload.
3. Restore a previously selected theme from `localStorage`.
4. If no saved theme exists, use `prefers-color-scheme`; default to light if the preference cannot be read.
5. Store the choice under a stable key such as `ordo-theme`.
6. Apply `data-theme="light"` or `data-theme="dark"` at the application root.
7. Initialize the theme as early as practical to avoid a flash of the wrong theme.
8. Use an accessible label such as “Switch to dark mode” or “Switch to light mode”.
9. Provide visible keyboard focus and an appropriate sun/moon icon.
10. Do not attempt to change the operating system theme.
11. Preserve the selection across navigation and refreshes.

### 5.2 Suggested implementation files

```text
src/theme/ThemeProvider.tsx
src/theme/useTheme.ts
src/components/layout/ThemeToggle.tsx
src/styles/themes.css
```

The theme provider owns initialization, state, persistence, and context. The toggle is a reusable accessible control.

### 5.3 Theme verification

Test both themes on every route, including:

- Header, navigation, footer.
- Cards, tables/lists, filters, inputs, dropdowns.
- Badges, alerts, dialogs/popovers.
- Loading, empty, error, and not-found states.
- Keyboard focus and disabled controls.

---

## 6. Application routes and global navigation

Implement these client-side routes:

| Route | Page | Purpose |
|---|---|---|
| `/` | Dashboard | Repository overview, metrics, issue previews |
| `/issues/attention` | Actionable Issues | Issues requiring attention |
| `/issues/attention/:issueNumber` | Actionable Issue Detail | Issue intelligence and code evidence |
| `/issues/closable` | Closable Issues | Issues that may be candidates for closure review |
| `/issues/closable/:issueNumber` | Closable Issue Detail | Closure recommendation and evidence |
| `/issues/:issueNumber/related-solved` | Related Solved Issues | Similar solved issues and contributor evidence |
| `/about` | About | Product explanation and goal |
| `/contact` | Contact Us | Contact form |
| `*` | Not Found | Helpful fallback and dashboard link |

### 6.1 Global header

Include:

- ORDO logo/wordmark.
- Home.
- Issues dropdown with Actionable Issues and Closable Issues.
- About.
- Contact Us.
- Theme toggle.

Requirements:

- Highlight the active route.
- Dropdown works with mouse, keyboard, and touch.
- Mobile navigation collapses into an accessible menu.
- Ensure menu state and focus behavior are keyboard accessible.
- Use semantic navigation and links.

### 6.2 Shared page layout

Use a common layout with:

- Global header.
- Main content container.
- Consistent page title and breadcrumb patterns.
- Footer where appropriate.
- Responsive navigation.
- Shared loading/error/empty-state presentation.

---

## 7. Page requirements

### 7.1 Dashboard — `/`

Follow `01 - Dashboard.png`.

Required content:

1. Repository URL input and repository load/analysis action, only when the repository submission contract is confirmed. In mock mode, the interaction must work using fixtures.
2. Repository identity and current ingestion/analysis status.
3. Five metric cards:
   - Total Issues.
   - Open Issues.
   - Closed Issues.
   - Issues Needing Attention.
   - Issues Recommended for Closure Review.
4. Actionable issue preview.
5. Closable issue preview.
6. Last synchronization time and analysis status, when supplied.
7. Clear loading, empty, failed, and not-yet-analyzed states.

Do not display made-up live repository metrics. Mock metrics must be clearly demo data.

### 7.2 Actionable Issues — `/issues/attention`

Follow `02 - A - Actionable Issues Dashboard.png`.

Required content:

- Page title and short explanation.
- Search input.
- Category filter.
- Priority filter when supported.
- Sort selector.
- Clear filters action.
- Result count.
- Pagination.
- Issue list rows/cards showing available fields:
  - Issue number and title.
  - Open/closed state.
  - Priority.
  - Categories.
  - Author/contributor.
  - Assignees.
  - Created/updated dates.
  - Attention status.
  - GitHub URL.
- Link to actionable issue detail.

Search, filtering, sorting, reset, and pagination must work in mock mode. Do not invent real API query parameters.

### 7.3 Actionable Issue Detail — `/issues/attention/:issueNumber`

Follow `02 - B - ORDO Issue Detail View - actionable.png`.

Display available fields:

- Breadcrumb back to Actionable Issues.
- Issue number and title.
- State, priority, categories, author/contributor, assignees, and timestamps.
- Link to the original GitHub issue.
- Issue description.
- Backend-provided AI summary.
- “Why this issue needs attention” explanation.
- Related code/files panel, including file paths, line ranges, and evidence links when provided.
- Related solved issues.
- Contributor recommendations and supporting contribution evidence when available.
- Analysis and retrieval status.
- “Summarize Issue” and “Investigate” controls only if their backend contracts are confirmed.

Do not invent summaries, code matches, contributors, or investigation results. If an action endpoint is not available, show a disabled state and explain that the feature is not available yet.

### 7.4 Closable Issues — `/issues/closable`

Follow `03 - A - Closable Issues Dashboard.png`.

Display:

- Page title and explanation that results are recommendations for human review, not automatic closures.
- Search input.
- Category filter.
- Priority filter when supported.
- Sort selector.
- Clear filters.
- Result count and pagination.
- Issue rows/cards with number, title, state, priority, categories, contributor, assignee, updated date, and closure status when available.
- Link to closure detail.

All list interactions must work in mock mode. Do not claim unsupported API filters.

### 7.5 Closable Issue Detail — `/issues/closable/:issueNumber`

Follow `03 - B - ORDO Issue Detail View - closable.png`.

Display:

- Breadcrumb back to Closable Issues.
- Issue number/title, state, metadata, category/priority badges, contributor and assignee.
- GitHub external link.
- Issue description.
- Closure recommendation status.
- “Why this issue can be considered for closure” explanation.
- Evidence panel: related PRs, solved issue references, timeline, or other evidence only when returned by the backend.
- Related solved issue link/card where available.
- Permission-verification state only when explicitly supplied by the backend.
- Prominent human-review notice.

**Product safety rule:** The frontend must never automatically close a GitHub issue. Do not add a “Close issue” action unless a separate approved, authenticated, human-confirmed backend workflow is specified. Respect and display `human_approval_required` when that field exists.

### 7.6 Related Solved Issues — `/issues/:issueNumber/related-solved`

Display:

- Breadcrumb to the originating issue.
- Origin issue context.
- Related solved issue number, title, description, and GitHub URL.
- Solution summary.
- Similarity score.
- Matched keywords.
- Previous contributors with rank, login/avatar/profile, contribution score/percentage, and evidence when available.

Display a similarity score as a percentage only if the API contract defines a 0–1 interpretation. Otherwise label it as a score without implying a percentage. Explain that contribution scores are evidence-based signals, not guarantees or objective ownership.

Do not invent related issues or contributor identities when data is missing.

### 7.7 About — `/about`

Follow `04 - ORDO About Page Wireframe.png`.

Include:

- “About ORDO” heading.
- Concise product description.
- “Our Goal” section explaining that ORDO helps maintainers understand issue urgency, find relevant code, identify related solved issues, and make evidence-informed decisions.
- Clear information hierarchy.

Do not invent company history, customer counts, testimonials, team members, or unsupported claims.

### 7.8 Contact Us — `/contact`

Follow `05 - Contact us.png`.

Create an accessible form with:

- Name.
- Email.
- Message/content.
- Submit button.
- Required-field validation.
- Email-format validation.
- Field-level error messages.
- Submitting state.
- Success confirmation only after the mock service or real API confirms success.
- API failure state with retry guidance.

Proposed request body:

```json
{
  "name": "string",
  "email": "string",
  "content": "string"
}
```

Confirm the actual contact endpoint and response contract before real API integration.

### 7.9 Not Found — `*`

- Display a clear 404 message.
- Provide a link/button to Dashboard.
- Keep global header and theme behavior.

---

## 8. API integration and data boundaries

### 8.1 Communication boundary

The frontend communicates with the FastAPI backend only.

- Never connect directly to PostgreSQL.
- Never expose database credentials in frontend code or environment variables.
- Never call GitHub APIs directly from browser code using a privileged token.
- Do not call LLM/model providers directly from the browser.
- Backend services own ingestion, persistence, retrieval, ML/LLM analysis, and authorization.
- The frontend presents the data and status returned by the backend.

The documented ORDO pipeline is:

1. GitHub API extraction.
2. Data normalization.
3. PostgreSQL persistence.
4. FastAPI coordination of retrieval and service layers.
5. ML/AI issue analysis.
6. FastAPI aggregation of source data and analysis output.
7. FastAPI returns frontend response contracts.

Keep GitHub source facts separate from ORDO-derived analysis. For example, issue title/body/state/labels are source facts; priority, ORDO categories, summary, attention reason, closure reason, similarity, and contributor ranking are derived analysis.

### 8.2 Proposed Stage 7 endpoints

The following endpoint paths are proposed frontend contracts from the supplied frontend specification. They are not proof that routes are implemented. Inspect the actual FastAPI OpenAPI document and confirm the contract before enabling real API calls.

| Method | Proposed endpoint | Purpose |
|---|---|---|
| GET | `/api/repository/dashboard` | Repository metrics and dashboard summary |
| GET | `/api/issues/attention` | Actionable issue list |
| GET | `/api/issues/{number}/attention` | Actionable issue detail |
| GET | `/api/issues/closable` | Closable issue list |
| GET | `/api/issues/{number}/closure` | Closure detail |
| GET | `/api/issues/{number}/related-solved` | Related solved issues and contributors |
| POST | `/api/contact` | Contact form submission |

Repository add/fetch/sync endpoint is not specified here. Do not invent it.

### 8.3 Contract questions to confirm

The API/backend owner must confirm:

- Repository submission, fetch, and sync endpoint, request, and response.
- Whether dashboard requires repository ID, full name, or another selector.
- Search/filter/sort query parameters.
- Pagination format and response metadata.
- Issue identifier strategy and repository scoping.
- Whether issue detail endpoints include code evidence, related issues, and contributors or require separate requests.
- Whether “Summarize Issue” and “Investigate” have supported endpoints.
- Authentication and authorization requirements.
- Private repository access behavior.
- Standard error response and request ID format.
- CORS policy and backend base URL.
- Contact endpoint response and failure behavior.

Until confirmed, complete the UI in mock mode and isolate unconfirmed operations behind service interfaces. Do not send guessed requests.

### 8.4 Suggested data types

Create TypeScript types from the approved API schema. The following are field inventories, not a finalized schema.

**Dashboard:**

- `repository`
- `total_issues`
- `open_issues`
- `closed_issues`
- `issues_need_attention`
- `issues_can_be_closed`
- `meta.analysis_status`
- `meta.last_synced_at`
- `meta.analysis_available`

**Actionable issue list item:**

- `number`, `title`, `state`, `priority`, `categories`
- `created_at`, `updated_at`
- `contributor` (`login`, `display_name`, `avatar`, `profile`)
- `assignees`
- `url`
- `attention_status`

**Actionable issue detail:**

- Issue fields and repository owner.
- Contributor and labels.
- Summary.
- Folder structure/root directory if supplied.
- Related code URLs and line references.
- Attention reason/status.
- Analysis and code-retrieval status.

**Closable issue list item:**

- Issue fields, priority, categories, contributor, assignee, URL, and closure status.

**Closure detail:**

- Issue data.
- Admin permission state if applicable.
- `closure_reason`.
- `closure_status`.
- `human_approval_required`.
- Related solved issue.
- Evidence/location fields.
- Original issue URL.

**Related solved issue:**

- Related issue number/title/description/URL.
- `solution_summary`.
- `similarity_score`.
- `matched_keywords`.
- `previous_contributors` with contribution score/percentage/evidence.

**Contact response:**

- `contact_id`, `name`, `email`, `content`, `submitted_at`, `status`, if returned by the approved contract.

Common documented values include:

- Priority: `very high`, `high`, `medium`, `low`, `very low`.
- Issue state: `open`, `closed`.
- Analysis status: `pending`, `processing`, `completed`, `failed`, `skipped`.
- Attention status: `needs_attention`, `not_required`, `pending_analysis`, `insufficient_evidence`.
- Closure status: `recommended_for_review`, `not_recommended`, `pending_analysis`, `insufficient_evidence`.
- Similarity score: 0–1 only if confirmed by contract.
- Contribution percentage: 0–100 only if confirmed by contract.
- Timestamps: ISO-8601 UTC.

Rules:

- Represent nullable values honestly in TypeScript.
- Never silently convert `null` or missing values to zero.
- Display unknown values as `—`, “Not available”, or a suitable pending state.
- Validate API payloads at runtime where practical.
- Do not use a UI type to silently redefine the backend contract.
- Keep API DTO types separate from presentation-only types when transformations are needed.

### 8.5 API client requirements

Create a centralized API client that handles:

- Configured base URL.
- JSON serialization and parsing.
- Request timeout/abort behavior.
- HTTP status handling.
- Typed application errors.
- Safe user-facing error messages.
- Optional request ID propagation if supported.
- Authentication only through the approved mechanism.
- No token or sensitive issue content in logs.

Do not scatter `fetch` calls throughout page components.

---

## 9. Mock mode and realistic development experience

The frontend must display a complete, populated interface when FastAPI is not running.

### 9.1 Configuration

Use environment variables such as:

```env
VITE_API_BASE_URL=http://localhost:8000
VITE_USE_MOCK_DATA=true
```

These are examples. Confirm the actual local backend URL and port with the backend owner.

### 9.2 Mock-mode requirements

- Mock mode is controlled centrally by `VITE_USE_MOCK_DATA`.
- Fixtures are typed against the frontend's approved/target DTOs.
- Mock services are separate from real API services.
- Mock mode supports navigation, search, filtering, sorting, pagination, details, theme switching, and contact form submission.
- Include representative pending, processing, completed, failed, empty, and error states.
- Use the example repository `microsoft/vscode` and issue `microsoft/vscode#345994` where useful to align with the supplied frontend brief.
- Clearly identify demo/mock data in development. Never present it as live analysis.
- A mock contact submission may return a deterministic demo response after validation; label it as a demo action.
- Do not embed secrets or real private issue data in fixtures.

When `VITE_USE_MOCK_DATA=false`, use the configured FastAPI base URL and only confirmed endpoint contracts. If the backend is unavailable, show a clear error and recovery action rather than silently falling back to mock data.

---

## 10. Recommended frontend folder structure

This is a proposed structure, not a claim about the current repository. Reconcile it with existing files before creating anything.

```text
apps/
└── web/
    ├── public/
    │   ├── favicon.svg
    │   └── logo.svg
    ├── src/
    │   ├── app/
    │   │   ├── App.tsx
    │   │   ├── router.tsx
    │   │   └── providers.tsx
    │   ├── assets/
    │   │   └── images/
    │   ├── theme/
    │   │   ├── ThemeProvider.tsx
    │   │   └── useTheme.ts
    │   ├── components/
    │   │   ├── layout/
    │   │   │   ├── AppLayout.tsx
    │   │   │   ├── Header.tsx
    │   │   │   ├── Navigation.tsx
    │   │   │   ├── MobileNavigation.tsx
    │   │   │   ├── Footer.tsx
    │   │   │   └── ThemeToggle.tsx
    │   │   ├── common/
    │   │   │   ├── Button.tsx
    │   │   │   ├── Input.tsx
    │   │   │   ├── Select.tsx
    │   │   │   ├── Badge.tsx
    │   │   │   ├── Avatar.tsx
    │   │   │   ├── Card.tsx
    │   │   │   ├── Loader.tsx
    │   │   │   ├── EmptyState.tsx
    │   │   │   ├── ErrorState.tsx
    │   │   │   ├── Pagination.tsx
    │   │   │   ├── Breadcrumbs.tsx
    │   │   │   └── ExternalLink.tsx
    │   │   ├── dashboard/
    │   │   │   ├── RepositoryForm.tsx
    │   │   │   ├── MetricCard.tsx
    │   │   │   ├── AttentionPreview.tsx
    │   │   │   ├── ClosablePreview.tsx
    │   │   │   └── AnalysisStatus.tsx
    │   │   ├── issues/
    │   │   │   ├── IssueCard.tsx
    │   │   │   ├── IssueList.tsx
    │   │   │   ├── IssueFilters.tsx
    │   │   │   ├── IssueSearch.tsx
    │   │   │   ├── PriorityBadge.tsx
    │   │   │   ├── IssueMetadata.tsx
    │   │   │   └── IssueDescription.tsx
    │   │   ├── analysis/
    │   │   │   ├── SummaryPanel.tsx
    │   │   │   ├── AttentionPanel.tsx
    │   │   │   ├── ClosurePanel.tsx
    │   │   │   ├── RelatedIssues.tsx
    │   │   │   ├── ContributorRanking.tsx
    │   │   │   ├── CodeEvidence.tsx
    │   │   │   └── HumanReviewNotice.tsx
    │   │   └── feedback/
    │   │       ├── Alert.tsx
    │   │       └── Toast.tsx
    │   ├── pages/
    │   │   ├── DashboardPage.tsx
    │   │   ├── ActionableIssuesPage.tsx
    │   │   ├── ActionableIssueDetailPage.tsx
    │   │   ├── ClosableIssuesPage.tsx
    │   │   ├── ClosableIssueDetailPage.tsx
    │   │   ├── RelatedIssuesPage.tsx
    │   │   ├── AboutPage.tsx
    │   │   ├── ContactPage.tsx
    │   │   └── NotFoundPage.tsx
    │   ├── services/
    │   │   ├── api/
    │   │   │   ├── apiClient.ts
    │   │   │   ├── dashboardApi.ts
    │   │   │   ├── issuesApi.ts
    │   │   │   ├── analysisApi.ts
    │   │   │   ├── contactApi.ts
    │   │   │   └── repositoryApi.ts
    │   │   └── mocks/
    │   │       ├── dashboardMock.ts
    │   │       ├── attentionIssuesMock.ts
    │   │       ├── closableIssuesMock.ts
    │   │       ├── issueDetailsMock.ts
    │   │       ├── relatedIssuesMock.ts
    │   │       └── contactMock.ts
    │   ├── hooks/
    │   │   ├── useDashboard.ts
    │   │   ├── useAttentionIssues.ts
    │   │   ├── useClosableIssues.ts
    │   │   ├── useIssueDetails.ts
    │   │   └── useContact.ts
    │   ├── types/
    │   │   ├── api.ts
    │   │   ├── common.ts
    │   │   ├── repository.ts
    │   │   ├── issue.ts
    │   │   └── analysis.ts
    │   ├── utils/
    │   │   ├── date.ts
    │   │   ├── formatters.ts
    │   │   ├── constants.ts
    │   │   └── validation.ts
    │   ├── styles/
    │   │   ├── themes.css
    │   │   ├── global.css
    │   │   ├── layout.css
    │   │   └── components.css
    │   ├── main.tsx
    │   └── vite-env.d.ts
    ├── index.html
    ├── package.json
    ├── package-lock.json
    ├── tsconfig.json
    ├── tsconfig.app.json
    ├── tsconfig.node.json
    ├── vite.config.ts
    ├── .env.example
    ├── .gitignore
    └── README.md

tests/
└── web/
    ├── unit/
    ├── components/
    ├── pages/
    ├── integration/
    ├── e2e/
    ├── fixtures/
    └── playwright.config.ts
```

The team may add a necessary file or adjust grouping to match existing conventions, but must preserve the two permitted roots.

---

## 11. Component and module responsibilities

### 11.1 Application bootstrap

- `main.tsx`: React entry point and global style imports.
- `App.tsx`: top-level application composition.
- `router.tsx`: declared routes and not-found route.
- `providers.tsx`: compose theme, query, and router providers.
- `index.html`: metadata, root element, favicon, and early theme initialization.
- `vite.config.ts`: Vite and Vitest configuration.
- TypeScript config: strict type checking.
- `package.json`: scripts for development, build, preview, typecheck, tests, and E2E.
- `.env.example`: document non-secret frontend configuration.
- `README.md`: install, run, build, test, mock/API modes, ownership boundaries, and known contract gaps.

### 11.2 Layout and common components

- `AppLayout`: shared header, content container, and footer.
- `Header`: brand and global controls.
- `Navigation`: desktop navigation and active-route state.
- `MobileNavigation`: accessible responsive menu.
- `Footer`: restrained product footer.
- Common controls: reusable and typed buttons, inputs, selects, badges, avatars, cards, pagination, breadcrumbs, and external links.
- `Loader`, `EmptyState`, and `ErrorState`: consistent state presentation.

### 11.3 Dashboard components

- `RepositoryForm`: controlled repository URL input, validation, submit state, and error feedback.
- `MetricCard`: metric label/value and optional icon; missing values display as unavailable.
- `AttentionPreview` and `ClosablePreview`: compact issue previews.
- `AnalysisStatus`: pending/processing/completed/failed/skipped state.

### 11.4 Issue components

- `IssueCard`: issue number/title/state/priority/categories/dates/author/assignees.
- `IssueList`: list composition with loading, empty, and error states.
- `IssueFilters`: category, priority, sorting, and reset.
- `IssueSearch`: controlled search and clear action.
- `PriorityBadge`: consistent priority mapping.
- `IssueMetadata`: author, assignee, timestamps, and repository.
- `IssueDescription`: safe display of issue body content.

### 11.5 Analysis components

- `SummaryPanel`: backend-provided summary only.
- `AttentionPanel`: attention status and explanation.
- `ClosurePanel`: closure status, reason, and evidence.
- `RelatedIssues`: related issue references and score labels.
- `ContributorRanking`: contributors and supporting evidence.
- `CodeEvidence`: paths, symbols, snippets, line ranges, and links when supplied.
- `HumanReviewNotice`: clear human approval requirement.

### 11.6 Services, hooks, types, and utilities

- API functions live in service modules, not page JSX.
- TanStack Query hooks own server-state subscriptions and query keys.
- Mock services implement the same interfaces as real services.
- Types reflect approved API contracts and preserve nullability.
- Utilities handle date, number, score, and display formatting.
- Validation handles repository URL and contact form inputs.
- Keep business logic out of page components.

---

## 12. Functional and state-management requirements

### 12.1 Server state

Use TanStack Query for API-backed state:

- Stable query keys.
- Explicit stale/cache behavior where appropriate.
- Loading, success, empty, and error states.
- Retry only for suitable transient failures.
- Query invalidation after successful mutations.
- Abort/cancel stale requests where practical.
- Avoid duplicate requests caused by component-level fetching.

Do not put server data into global React context without a demonstrated need.

### 12.2 Local UI state

Use component state or a small shared context for:

- Search input.
- Selected filters.
- Sort selection.
- Current page.
- Dropdown and mobile menu state.
- Theme state.
- Contact form field values and validation.

Keep state ownership close to the component that needs it.

### 12.3 Interaction requirements

- All navigation links work.
- Issues dropdown works on desktop and mobile.
- Search works in mock mode.
- Category and priority filters work in mock mode.
- Sorting and pagination work in mock mode.
- Clear filters resets all related controls.
- Issue list links open the correct detail route.
- Related-solved navigation retains the originating issue number.
- Repository input validates and displays actionable feedback.
- Contact form validates and reports accurate submission state.
- Buttons without a supported action are disabled or clearly marked unavailable.
- No control may imply a backend operation succeeded before receiving a successful response.

---

## 13. Accessibility, security, and privacy

### 13.1 Accessibility

- Use semantic HTML landmarks and headings.
- Associate labels and descriptions with form fields.
- Support keyboard navigation for menus, dropdowns, dialogs, and forms.
- Provide visible focus indicators.
- Use accessible names for icon-only buttons.
- Do not rely on color alone to communicate priority or status.
- Ensure adequate contrast in both themes.
- Announce important async status changes accessibly.
- Respect reduced-motion preferences.
- Avoid horizontal overflow at mobile widths.

### 13.2 Security and privacy

- Never expose GitHub tokens, database credentials, LLM keys, or backend secrets.
- Never connect directly to PostgreSQL from the browser.
- Do not render issue body or comment content as trusted HTML.
- If Markdown rendering is introduced, sanitize untrusted content and disable unsafe HTML.
- External links should use safe `target`/`rel` attributes when opening a new tab.
- Do not log tokens, full private issue bodies, or sensitive code content.
- Do not send private repository content to a third-party service from the frontend.
- Authentication and authorization behavior must follow backend/Security approval.
- Do not claim permission verification unless the backend provides it.

### 13.3 Issue closure safety

ORDO's closable list is a recommendation for human review. The frontend must not automatically close issues. Do not add a close operation unless a separate approved workflow explicitly defines authentication, authorization, human confirmation, audit behavior, and backend contracts.

---

## 14. Responsive behavior

Review at approximately these viewport widths:

| Width | Expected behavior |
|---:|---|
| 1440px | Full desktop navigation, dashboard metrics, multi-column detail layout |
| 1024px | Flexible columns and tablet-friendly navigation |
| 768px | Compact layout, wrapped filters, reduced column count |
| 375px | Mobile menu, stacked cards, usable forms, no horizontal overflow |

Requirements:

- Use responsive CSS rather than fixed desktop widths.
- Convert multi-column panels to stacked layouts on narrow screens.
- Keep filters usable and discoverable on mobile.
- Make issue rows readable without forcing the whole page to scroll horizontally.
- Ensure touch targets are sufficiently large.
- Test theme and navigation at mobile sizes.

---

## 15. Testing strategy

All frontend tests, fixtures, and Playwright configuration belong under `tests/web/`.

### 15.1 Unit tests

Cover:

- Date and number formatters.
- Priority/status mappings.
- Repository URL validation.
- Contact form validation.
- API error parsing.
- Score display rules and nullable values.

### 15.2 Component tests

Cover:

- Theme toggle.
- Metric card.
- Issue card.
- Pagination.
- Search and filters.
- Empty/error/loading states.
- Navigation menu.

### 15.3 Page tests

Cover:

- Dashboard.
- Actionable issue list and detail.
- Closable issue list and detail.
- Related solved issues.
- Contact form.
- Not-found page.

### 15.4 API/service tests

Use mocked HTTP responses. Cover:

- Correct URL, method, headers, and request body.
- Success payload parsing.
- Empty results.
- Validation failures.
- HTTP errors.
- Timeout/abort.
- Malformed JSON or invalid response shapes.
- Mock and real service selection.

### 15.5 End-to-end tests

At minimum:

- Dashboard loads in mock mode without FastAPI.
- Global navigation works.
- Actionable issue list filters and opens details.
- Closable issue list filters and opens details.
- Related solved issue route works.
- Contact form validation and demo submission work.
- Theme toggles and persists after refresh.
- Mobile navigation works.
- Unknown routes show the 404 page.
- No issue is closed automatically.

Do not require production credentials or call live GitHub in ordinary tests. Any live integration test must be opt-in and clearly documented.

### 15.6 Test result reporting

Report only commands actually executed. Use `PASS`, `FAIL`, `BLOCKED`, or `NOT RUN` accurately. Never claim a test passed because it is present or because the application appears to launch.

---

## 16. Implementation sequence

Follow this sequence while respecting existing repository state:

1. Inspect Git status, branch, repository tree, and existing frontend work.
2. Read the project requirements, architecture, API contract, and this role blueprint.
3. Inspect the UI/UX reference images.
4. Confirm frontend ownership boundaries and existing package manager.
5. Confirm the current FastAPI OpenAPI document and mark unconfirmed endpoints.
6. Create or adapt the Vite + React + TypeScript application inside `apps/web/`.
7. Configure strict TypeScript, scripts, and local tooling.
8. Implement theme tokens, ThemeProvider, and theme toggle.
9. Implement application providers, routes, global layout, header, navigation, and footer.
10. Implement reusable common components.
11. Define API DTO types and mock fixtures.
12. Implement the dashboard.
13. Implement actionable issue list and detail.
14. Implement closable issue list and detail.
15. Implement related solved issues.
16. Implement About and Contact pages.
17. Implement API client, endpoint services, and query hooks.
18. Implement loading, empty, error, pending, processing, and failed states.
19. Complete responsive and accessibility refinements.
20. Add unit, component, service, page, and E2E tests.
21. Run typecheck, tests, and production build.
22. Fix discovered issues and perform a final diff/ownership review.
23. Update the frontend README and prepare handover notes.

If API contracts are incomplete, continue with mock-mode UI and document the integration blocker. Do not invent production endpoint behavior.

Stop and request approval if a required change conflicts with existing work, changes another team's files, modifies shared contracts, or requires a cross-role decision.

---

## 17. Development commands and scripts

Adapt commands to the actual repository package manager and configuration.

Example scripts for `apps/web/package.json`:

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "typecheck": "tsc -b --pretty",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "playwright test --config ../../tests/web/playwright.config.ts"
  }
}
```

Example commands from the repository root when npm is the approved package manager:

```bash
npm --prefix apps/web install
npm --prefix apps/web run dev
npm --prefix apps/web run typecheck
npm --prefix apps/web run test
npm --prefix apps/web run build
npm --prefix apps/web run test:e2e
```

The development server should display the populated ORDO interface without requiring FastAPI to be running when mock mode is enabled. The normal Vite development URL is often `http://localhost:5173`, but report the actual URL printed by the running server.

Do not create root-level scripts or configuration solely for convenience.

---

## 18. Git, review, and collaboration

- Work only on the branch assigned or approved by the Team Lead.
- Do not commit directly to protected release branches unless explicitly authorized.
- Keep commits focused on frontend work.
- Do not stage unrelated files.
- Review `git diff` and `git status` before committing.
- Do not include `.env`, credentials, private issue content, local caches, or generated build artifacts.
- Coordinate API contract changes with the API/Backend Engineer.
- Coordinate changes to shared requirements or architecture with the Team Lead.
- Coordinate security-sensitive behavior with the Security/Privacy Reviewer.
- Coordinate test expectations with QA.
- Do not modify backend, database, or shared package code to make the frontend compile.

A pull request must describe:

- User-facing changes.
- Files created/modified.
- API contracts consumed.
- Mock-mode behavior.
- Tests and exact results.
- Accessibility/responsive checks.
- Known limitations and blockers.
- Confirmation that only permitted frontend directories were changed.

---

## 19. Definition of Done

### Structure and ownership

- [ ] All frontend source, styles, assets, configuration, and documentation are inside `apps/web/`.
- [ ] All frontend tests, fixtures, and Playwright configuration are inside `tests/web/`.
- [ ] No root/shared/backend/database files were modified without explicit approval.
- [ ] Existing work was inspected and preserved.
- [ ] The final diff contains only intended changes.

### Pages and design

- [ ] Dashboard implemented.
- [ ] Actionable Issues list implemented.
- [ ] Actionable Issue Detail implemented.
- [ ] Closable Issues list implemented.
- [ ] Closable Issue Detail implemented.
- [ ] Related Solved Issues implemented.
- [ ] About implemented.
- [ ] Contact implemented.
- [ ] Not Found implemented.
- [ ] Supplied design references were inspected and followed.
- [ ] GitHub-inspired visual system is consistent.

### Theme and responsive behavior

- [ ] Global theme toggle is present.
- [ ] Light and dark themes cover every route and component.
- [ ] Theme persists after refresh and navigation.
- [ ] OS preference is used only when no saved choice exists.
- [ ] Focus and contrast are acceptable in both themes.
- [ ] Desktop, tablet, and mobile layouts were reviewed.
- [ ] No major mobile horizontal overflow exists.

### Functionality and data correctness

- [ ] Mock mode works without FastAPI.
- [ ] Mock data is clearly identified as demo data.
- [ ] Search, filters, sorting, reset, and pagination work in mock mode.
- [ ] Issue detail and related issue navigation work.
- [ ] Repository input validation works.
- [ ] Contact form validation and result states work.
- [ ] Real API mode uses confirmed contracts only.
- [ ] Nullable values are not silently converted to zero.
- [ ] Unsupported actions are not falsely represented as functional.
- [ ] The frontend never automatically closes a GitHub issue.
- [ ] Untrusted issue content is rendered safely.
- [ ] No secrets are exposed.

### Engineering and verification

- [ ] Strict TypeScript check passes.
- [ ] Unit/component/service tests pass.
- [ ] E2E tests pass or environment limitations are documented precisely.
- [ ] Production build succeeds.
- [ ] Development server starts and renders the intended UI.
- [ ] `apps/web/README.md` contains setup, run, build, test, and configuration instructions.
- [ ] API contract gaps are documented with the responsible owner.
- [ ] Final report lists exact files, commands, actual results, and known limitations.

---

## 20. Final handover report

At completion, provide:

1. Summary of frontend functionality implemented.
2. Actual folder structure created or modified.
3. Complete list of created and modified files.
4. Confirmation that all frontend application changes stayed inside `apps/web/`.
5. Confirmation that all frontend tests and fixtures stayed inside `tests/web/`.
6. Exact install and start commands.
7. Actual local development URL.
8. How to switch between mock mode and real API mode.
9. API contracts that remain unconfirmed.
10. Exact typecheck, unit test, E2E, and build commands executed.
11. Actual result of each command.
12. Known limitations, blockers, and required follow-up owners.

Do not state that the frontend is complete unless the applicable Definition of Done checks have been verified.

---

## 21. Governing principle

**Build the React + TypeScript frontend as a typed, accessible, responsive client of ORDO's FastAPI backend. Preserve the approved product workflows, display evidence honestly, keep mock and real API modes separate, and never cross the frontend ownership boundary.**
