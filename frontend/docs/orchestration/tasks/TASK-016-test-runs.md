# TASK-016: Test Runs Page

- **Status**: READY_FOR_REVIEW
- **Created**: 2026-12-22   **Started**: 2026-12-22   **Completed**: -
- **Branch**: `feat/fe-test-runs`   **Target version**: `0.0.1-alpha`
- **Requested by**: Memo   **Approved plan**: Yes
- **Type**: feature / page
- **Depends on**: TASK-015

---

## Goal & Scope

- **Goal**: Let a user run a suite, follow it and see why a test failed.
- **In scope**: `/runs`, `src/features/runs/`, the link to it from the test cases page, and parts now shared by both pages.
- **Out of scope**: scheduled runs, comparing runs, and the reports page.

## Deliverables

1. Start a run for a suite and an environment. The page shows the address that receives the requests.
2. Follow the run live, cancel it, or run it again. The page asks for the run once a second until it ends.
3. Filter the results and open one to see its checks, response and request.
4. List earlier runs of the project.
5. The project, suite and run are in the URL, so a link opens the same run.
6. The mock API sends requests to the address of the chosen environment.
7. Endpoint paths and methods are larger and heavier on every page.
8. New dependency: `@radix-ui/react-progress`, for the shadcn/ui progress bar.

## Decisions

- DEC-018

## Verification

- `pnpm test`: 89 of 89 passed.
- `tsc -b` and build: passed.
- `check-tokens`: 0 violations.
- Chromium at 390, 1280 and 1440px, in one theme each: no sideways scrolling and no page errors.
