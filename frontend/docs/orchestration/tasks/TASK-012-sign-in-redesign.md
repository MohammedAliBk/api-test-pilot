# TASK-012: Sign-in Redesign

- **Status**: READY_FOR_REVIEW
- **Created**: 2026-12-22   **Started**: 2026-12-22   **Completed**: -
- **Branch**: `feat/fe-sign-in-redesign`   **Target version**: `0.0.1-alpha`
- **Requested by**: Memo   **Approved plan**: Yes
- **Type**: feature / page
- **Depends on**: TASK-011

---

## Goal & Scope

- **Goal**: Rebuild the sign-in and sign-up page in the approved design.
- **In scope**: `src/features/auth/components/`, its tests and the unused login background.
- **Out of scope**: auth API, session handling, Google sign-in (still disabled).

## Deliverables

1. Split page: form on the left, the emblem as an animated point cloud on the right.
2. The emblem forms once, turns by at most 10 degrees and stops drawing when at rest. Screens under 1024px never mount it. Reduced motion shows it still.
3. Sign-up can be submitted without consent and then explains what is missing.
4. "Forgot password?" is left out because the backend has no endpoint for it.

## Decisions

- DEC-018

## Verification

- `pnpm test`: 44 of 44 passed.
- `tsc -b`: passed.
- `check-tokens`: 0 violations.
- Chromium at 390, 820 and 1280px, dark and light: no sideways scrolling and no page errors.
