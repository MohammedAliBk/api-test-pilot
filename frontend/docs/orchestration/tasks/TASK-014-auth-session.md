# TASK-014: Registration Fix & Encrypted Session

- **Status**: READY_FOR_REVIEW
- **Created**: 2026-12-22   **Started**: 2026-12-22   **Completed**: -
- **Branch**: `fix/fe-auth-session`   **Target version**: `0.0.1-alpha`
- **Requested by**: Memo   **Approved plan**: Yes
- **Type**: bug fix / security
- **Depends on**: TASK-012

---

## Goal & Scope

- **Goal**: Make registration agree with the backend, and stop keeping the session in plain text.
- **In scope**: `src/features/auth/`, `src/lib/session/`, and the places that read the session.
- **Out of scope**: backend changes, token refresh, Google sign-in.

## Deliverables

1. The password rules equal `RegisterCommandValidator`: a small letter, a capital letter, a number and a symbol. The form also asks for 8 characters.
2. Each message from the backend appears under its field, and the focus moves there. Before, the format of these errors broke the page.
3. A message that belongs to no field, such as a lost connection, appears above the button.
4. Names and emails are trimmed.
5. The session is saved in one encrypted cookie. Sessions in `localStorage` are moved there once.
6. A profile answer that arrives after a sign-out no longer signs the user back in.
7. New dev dependency: `fake-indexeddb`, for the session tests.

## Decisions

- DEC-020

## Verification

- `pnpm test`: 74 of 74 passed.
- `tsc -b`: passed.
- `check-tokens`: 0 violations.
- Chromium, with a stand-in for the auth API: refused registration, taken email, sign-up, reload and sign-out.
