# TASK-006: Mock API (MSW) & Contract Layer

- **Status**: READY_FOR_REVIEW
- **Created**: 2026-10-25   **Started**: 2026-12-22   **Completed**: -
- **Branch**: `feat/fe-mock-contract-layer`   **Target version**: `0.0.1-alpha`
- **Requested by**: Memo   **Approved plan**: Yes
- **Type**: feature / api

---

## Goal & Scope

- **Goal**: Let the frontend build its screens before the backend endpoints exist, with types that match the backend's documented plan.
- **In scope**: provisional contract, generated types, typed client, MSW handlers with sample data, tests.
- **Out of scope**: screens, auth endpoints (already real), changes outside `frontend/`.

## Deliverables

1. `docs/architecture/api-contract.provisional.yaml` and its guide `api-contract.md`.
2. `src/lib/api/`: generated types and `apiClient`, which sends the stored token.
3. `src/mocks/`: handlers and an in-memory database. Runs progress with time and can be cancelled.
4. `VITE_ENABLE_MOCKS` flag, off by default and ignored in production builds.

## Decisions

- DEC-017: MSW v2 and a frontend-owned provisional contract.

## Verification

- `pnpm test`: 40/40 passed, 17 of them for this layer.
- `pnpm build` (includes `tsc -b`): passed. No mock code in the production bundle.
- `check-tokens`: 0 violations.
- `pnpm@12 install --frozen-lockfile`: passed.
- Chromium, mocks on: a run went Queued, Running, Failed with 12 finished cases. Mocks off: requests reached the network and no service worker was registered.
