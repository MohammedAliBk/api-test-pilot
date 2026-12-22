# TASK-015: Test Cases Page

- **Status**: READY_FOR_REVIEW
- **Created**: 2026-12-22   **Started**: 2026-12-22   **Completed**: -
- **Branch**: `feat/fe-test-cases`   **Target version**: `0.0.1-alpha`
- **Requested by**: Memo   **Approved plan**: Yes
- **Type**: feature / page
- **Depends on**: TASK-004, TASK-014

---

## Goal & Scope

- **Goal**: Let a user review the tests of a suite before running them.
- **In scope**: `/cases`, `src/features/cases/`, and the link to it from the import page.
- **Out of scope**: editing, disabling and running tests. The API has no endpoints for the first two, and running belongs to the Test runs page.

## Deliverables

1. Tests are grouped by endpoint, with a search and a category filter.
2. A side panel shows the checks and the request of one test.
3. The project and suite are in the URL, so a link opens the same list.
4. The import page opens the suite it just created.
5. `send` and `MethodLabel` are now shared between screens.

## Decisions

- DEC-018

## Verification

- `pnpm test`: 79 of 79 passed.
- `tsc -b`: passed.
- `check-tokens`: 0 violations.
- Chromium at 390, 1280 and 1440px, dark and light: no sideways scrolling and no page errors.
