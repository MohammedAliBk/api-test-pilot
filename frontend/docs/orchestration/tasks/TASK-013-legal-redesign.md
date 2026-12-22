# TASK-013: Legal Pages Redesign

- **Status**: READY_FOR_REVIEW
- **Created**: 2026-12-22   **Started**: 2026-12-22   **Completed**: -
- **Branch**: `feat/fe-legal-redesign`   **Target version**: `0.0.1-alpha`
- **Requested by**: Memo   **Approved plan**: Yes
- **Type**: feature / page
- **Depends on**: TASK-011

---

## Goal & Scope

- **Goal**: Make the Terms of Service and Privacy Policy easy to read, without logos or animation.
- **In scope**: `src/features/legal/` replaces the two page files.
- **Out of scope**: changes to the legal text, except the product name and spacing before punctuation.

## Deliverables

1. One `LegalPage` for both documents, with text kept in `content.ts`.
2. Contents list that follows the reading position, and tabs between the documents.

## Decisions

- DEC-018

## Verification

- `pnpm test`: 45 of 45 passed.
- `tsc -b`: passed.
- `check-tokens`: 0 violations.
- Chromium at 390, 820 and 1280px, dark and light: no sideways scrolling and no page errors.
