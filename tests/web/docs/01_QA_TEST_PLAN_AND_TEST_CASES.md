# ORDO — QA Test Plan and Test Case Catalogue

**Product:** ORDO — AI-powered GitHub Issue Intelligence Platform  
**Target:** Existing React + TypeScript + Vite frontend  
**Test location:** `tests/web/`  
**Primary mode:** Mock mode unless a verified backend contract is found

## 1. Purpose

Validate the existing ORDO frontend against its documented user workflows and actual implementation. The tests must verify user-visible behavior, data handling, error handling, accessibility basics, and safety boundaries without inventing backend functionality.

## 2. Scope

### In scope
- Pure frontend utilities.
- React components and pages.
- Client-side form validation.
- Theme selection and persistence.
- Routing and navigation.
- Search, filtering and pagination.
- Mock services and fixtures.
- API client behavior in isolation.
- Responsive and keyboard interactions.
- Safe external links and user-facing errors.
- Critical mock-mode browser journeys.

### Out of scope unless verified and approved
- Live FastAPI integration when no verified OpenAPI contract exists.
- GitHub ingestion and GitHub API behavior.
- Database behavior.
- ML classification and root-cause analysis.
- Real issue closure or any automated closure action.
- Production credentials, production repositories and live user data.

## 3. Test case status vocabulary

| Status | Meaning |
|---|---|
| PASS | Executed and actual result matches expected result |
| FAIL | Executed and actual result contradicts expected result |
| BLOCKED | Cannot execute because a dependency, contract, environment or approval is missing |
| SKIPPED | Deliberately not run; reason recorded |
| NOT APPLICABLE | Feature is not implemented or not in the verified scope |
| NOT RUN | Test is defined but has not yet been executed |

Do not use PASS for code inspection alone.

## 4. Unit test cases

| ID | Area | Scenario | Expected result |
|---|---|---|---|
| UT-001 | Date formatter | Valid date input | Correct documented display format |
| UT-002 | Date formatter | Invalid/null date, if accepted by function | Safe fallback; no unhandled exception |
| UT-003 | Number formatter | Integer and decimal values | Correct formatting |
| UT-004 | Number formatter | Zero, null or undefined where supported | Documented safe display |
| UT-005 | Priority mapping | Every supported priority value | Correct label/style mapping |
| UT-006 | Priority mapping | Unknown priority | Safe fallback; no crash |
| UT-007 | Status mapping | Every supported status | Correct label/style mapping |
| UT-008 | Status mapping | Unknown status | Safe fallback |
| UT-009 | Repository URL validation | Valid supported GitHub URL | Accepted and normalized as specified |
| UT-010 | Repository URL validation | Invalid host or malformed URL | Rejected with clear validation result |
| UT-011 | Repository URL validation | Empty/whitespace input | Rejected |
| UT-012 | Contact validation | All required fields valid | Accepted |
| UT-013 | Contact validation | Missing required field | Rejected with field-specific error |
| UT-014 | Contact validation | Invalid email | Rejected |
| UT-015 | Contact validation | Whitespace-only values | Rejected where required |
| UT-016 | API error parser | Known HTTP error shape | Safe readable message |
| UT-017 | API error parser | Unknown/malformed error | Generic safe fallback; no stack trace/secrets |
| UT-018 | Score display | Valid numeric score | Correct documented display |
| UT-019 | Score display | Null/undefined score | Safe placeholder; no `NaN`/crash |
| UT-020 | Pagination | First/last page boundaries | Cannot move outside valid page range |
| UT-021 | Filtering | Matching filter value | Only matching records returned |
| UT-022 | Filtering | No matching records | Empty result, not an exception |

**Implementation note:** Find actual exported helpers before writing tests. If an expected helper is embedded in a component or absent, record that fact and ask whether extraction/refactoring is approved. Do not create fake production utilities just to make these test cases exist.

## 5. Component and page test cases

| ID | Component/page | Action | Expected result |
|---|---|---|---|
| CT-001 | Theme toggle | Switch light to dark | Theme changes and accessible state is exposed |
| CT-002 | Theme toggle | Refresh after selecting theme | Selected theme persists if persistence is implemented |
| CT-003 | Metric card | Render representative metric | Label and value are visible |
| CT-004 | Issue card | Render representative issue | Title, metadata and priority/status are displayed |
| CT-005 | Pagination | Click next/previous | Correct page is shown; boundaries are respected |
| CT-006 | Search | Enter matching query | Matching issues are shown |
| CT-007 | Search | Enter unmatched query | Empty state is shown |
| CT-008 | Filters | Select a filter | Results reflect the selected filter |
| CT-009 | Loading state | Render while data is loading | Loading feedback is visible and accessible |
| CT-010 | Empty state | Render empty data | Clear empty-state message is visible |
| CT-011 | Error state | Render failed request state | Safe error message and recovery affordance appear |
| CT-012 | Navigation | Activate each primary nav item | Correct route/page opens |
| CT-013 | Mobile navigation | Open/close menu using keyboard and pointer | Menu state and navigation work |
| CT-014 | Dashboard | Render with mock data | Dashboard metrics and sections appear |
| CT-015 | Actionable list | Render and filter records | Correct actionable records appear |
| CT-016 | Actionable detail | Open an issue | Matching detail and evidence are displayed |
| CT-017 | Closable list | Render and filter records | Correct candidate records appear |
| CT-018 | Closable detail | Open a candidate | Detail and human-review messaging appear |
| CT-019 | Related solved issues | Open related issues | Related results or documented empty state appears |
| CT-020 | Contact form | Submit invalid form | Submission blocked and field errors shown |
| CT-021 | Contact form | Submit valid form in mock mode | Demo success feedback shown; no real API required |
| CT-022 | Contact form | Submit service failure | Safe error feedback shown |
| CT-023 | Not-found page | Visit unknown route | Not-found page appears with navigation path |
| CT-024 | External link | Inspect and activate external link | Correct destination; safe `target`/`rel` behavior where new tab used |

## 6. API client and service test cases

These are frontend boundary tests. They do not prove a live backend exists.

| ID | Area | Scenario | Expected result |
|---|---|---|---|
| API-001 | API client | GET request | Correct URL and GET method |
| API-002 | API client | POST request | Correct URL, method and serialized body |
| API-003 | API client | JSON request | Appropriate content type and headers |
| API-004 | API client | Successful JSON response | Parsed response returned |
| API-005 | API client | Empty successful response | Handled according to actual client contract |
| API-006 | API client | Non-2xx response | Typed/recoverable error or documented error behavior |
| API-007 | API client | Error response contains internal details | User-facing message does not expose stack traces/secrets |
| API-008 | API client | Malformed JSON | Safe parse failure |
| API-009 | API client | Abort/timeout | Request cancellation handled if implemented |
| API-010 | Issue services | Mock mode enabled | Mock service is selected; network is not called |
| API-011 | Issue services | Mock mode disabled | API client is used with the configured endpoint |
| API-012 | Issue services | List payload is array | Correct records returned |
| API-013 | Issue services | List payload uses supported `items` envelope | Correct records returned |
| API-014 | Issue services | Unexpected payload | Safe documented behavior |
| API-015 | Contact service | Mock mode enabled | Mock submission path used |
| API-016 | Contact service | Mock mode disabled | API client receives configured contact endpoint and payload |

Do not invent endpoint paths. Assert against the actual `endpoints` module and verified code.

## 7. End-to-end test cases

Run in mock mode unless a verified backend is explicitly available.

| ID | Journey | Steps | Expected result |
|---|---|---|---|
| E2E-001 | Dashboard | Open application root | Dashboard loads with mock content |
| E2E-002 | Navigation | Visit each global navigation item | Correct page loads |
| E2E-003 | Actionable issues | Open list, filter, select an issue | Filtered list and correct detail appear |
| E2E-004 | Closable issues | Open list, filter, select a candidate | Correct candidate detail appears |
| E2E-005 | Related issues | Navigate to related solved issues | Related results or empty state appears |
| E2E-006 | Contact validation | Submit incomplete form | Validation prevents submission |
| E2E-007 | Contact demo | Submit valid form in mock mode | Success feedback appears |
| E2E-008 | Theme persistence | Change theme and reload | Selected theme remains |
| E2E-009 | Mobile navigation | Use app at mobile viewport | Menu opens, closes and routes correctly |
| E2E-010 | Unknown route | Visit invalid path | Not-found page appears |
| E2E-011 | Human review | Inspect closable issue workflow | No issue is closed automatically |

## 8. Accessibility and responsive checks

| ID | Check | Expected result |
|---|---|---|
| A11Y-001 | Keyboard navigation | Interactive controls are reachable by keyboard |
| A11Y-002 | Focus visibility | Focus indicator is visible |
| A11Y-003 | Form labels | Inputs have accessible names |
| A11Y-004 | Button/link names | Interactive controls have meaningful accessible names |
| A11Y-005 | Error feedback | Validation/error messages are programmatically associated where appropriate |
| A11Y-006 | Heading structure | Pages use a sensible heading hierarchy |
| A11Y-007 | External links | New-tab links use safe `rel` attributes |
| RESP-001 | 375px viewport | No unintended horizontal overflow; content remains usable |
| RESP-002 | 640px viewport | Mobile breakpoint layout is usable |
| RESP-003 | 768px viewport | Tablet layout is usable |
| RESP-004 | 900px viewport | Tablet/desktop transition is usable |
| RESP-005 | 1440px viewport | Desktop layout remains readable |

Automated checks are not a substitute for manual assistive-technology review.

## 9. Security-oriented frontend checks

| ID | Check | Expected result |
|---|---|---|
| SEC-001 | Secret scan of frontend source and test fixtures | No credentials/tokens committed |
| SEC-002 | External link attributes | `noopener noreferrer` used when opening new tabs |
| SEC-003 | Unsafe HTML rendering | No untrusted content passed to unsafe HTML injection |
| SEC-004 | Error messages | No stack traces, credentials or internal environment values shown |
| SEC-005 | Browser storage | No secrets or sensitive tokens stored in localStorage |
| SEC-006 | Test fixtures | Synthetic data only |
| SEC-007 | Network isolation | Unit/component tests do not call uncontrolled external services |

## 10. Coverage guidance

- Measure coverage after meaningful tests are implemented.
- Report statements, branches, functions and lines if the tool supports them.
- Identify untested critical paths.
- Do not invent a percentage or enforce an arbitrary threshold without team approval.
- A high percentage does not prove correctness; review test quality and critical user journeys.

## 11. Acceptance

The test plan is complete when each applicable case has an execution status, evidence and a reason for any blocked, skipped or not-applicable item. Keep this catalogue updated as implementation changes.
