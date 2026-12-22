# TASK-011: Brand Theme & App Shell

- **Status**: READY_FOR_REVIEW
- **Created**: 2026-12-22   **Started**: 2026-12-22   **Completed**: -
- **Branch**: `feat/fe-brand-shell`   **Target version**: `0.0.1-alpha`
- **Requested by**: Memo   **Approved plan**: Yes
- **Type**: feature / design system
- **Depends on**: TASK-010

---

## Goal & Scope

- **Goal**: Give the app the look approved by Memo: stock shadcn/ui components, the colours of the Visual Identity Guidelines v1.0, and the name Drag API.
- **In scope**: tokens, Tailwind preset, library components, sidebar and header, routes for the main screens, placeholder pages.
- **Out of scope**: sign-in, legal and import screens (own tasks).

## Deliverables

1. `design/reference/tokens.css` and `tailwind.preset.js`: brand palette, stock sizes and radii. Opacity modifiers such as `bg-primary/90` now work.
2. `src/components/ui/`: unmodified shadcn/ui 2.3.0 (`new-york`) files.
3. `AppShell`, `AppSidebar`, `NavUser`, `PageHeader` and routes `/upload`, `/cases`, `/runs`, `/reports`.
4. The home page no longer plays an animation, so `lottie-react` is removed.
5. The collapse button sits in the sidebar, beside the logo. Small screens keep it in the header, because the sidebar is a closed drawer there.

## Decisions

- DEC-018

## Verification

- `pnpm test`: 43 of 43 passed.
- `tsc -b`: passed.
- `check-tokens`: 0 violations.
- Chromium at 390, 820 and 1280px, dark and light: no sideways scrolling and no page errors.
