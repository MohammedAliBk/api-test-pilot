# TASK-004: Import API Page

- **Status**: READY_FOR_REVIEW
- **Created**: 2026-12-22   **Started**: 2026-12-22   **Completed**: -
- **Branch**: `feat/fe-import-api`   **Target version**: `0.0.1-alpha`
- **Requested by**: Memo   **Approved plan**: Yes
- **Type**: feature / page
- **Depends on**: TASK-006, TASK-011

---

## Goal & Scope

- **Goal**: Let a user import an OpenAPI or Swagger file, choose endpoints and generate tests.
- **In scope**: `/upload`, the document reader, the calls to the provisional API and the mock data behind them.
- **Out of scope**: test case review, endpoint details.

## Deliverables

1. `src/lib/openapi/`: reads OpenAPI 3 and Swagger 2, JSON or YAML. New dependency: `yaml`.
2. `src/features/import/`: three steps, where finished steps fold into one line.
3. A failed generation continues from the last finished call, so nothing is created twice.
4. The mock API reads uploaded documents and returns cases for their endpoints.
5. From 768px wide the page fits the window, and only the endpoint list scrolls. Windows shorter than about 700px still scroll.

## Decisions

- DEC-019

## Verification

- `pnpm test`: 59 of 59 passed.
- `tsc -b`: passed.
- `check-tokens`: 0 violations.
- Chromium at 390, 820 and 1280px, dark and light: no sideways scrolling and no page errors.
