# DECISIONS.md — Architecture Decision Records (ADR)

This document is the chronological log of all architectural, library, schema, and design decisions made for the API Test Pilot frontend. Decisions are immutable; superseded decisions are marked with a reference to the superseding decision.

---

### DEC-001: UI Language & Localization Strategy
- **Date**: 2026-10-24
- **Related Task**: TASK-001
- **Question**: What language strategy should the frontend UI adopt?
- **Options Considered**:
  1. English UI first with architectural readiness for Arabic/RTL (Recommended).
  2. Arabic-first UI with RTL layout.
  3. Full bilingual (English + Arabic) with language toggle from day one.
- **Decision**: Option 1. English-first for developer tool usability, with architecture structured for seamless Arabic/RTL localization (font tokens, bidi isolation `<bdi>`, logical CSS properties).
- **Rationale**: API Test Pilot is primarily a developer and QA engineering platform. Standardizing on English simplifies integration with OpenAPI specifications and code viewers while retaining full architectural support for RTL localization.
- **Consequences**: User copy in code defaults to English; numeric figures and status tags must use `<bdi>` and `tabular-nums`.

---

### DEC-002: Theme Support & Default Color Mode
- **Date**: 2026-10-24
- **Related Task**: TASK-001
- **Question**: What themes should be supported and what is the default mode?
- **Options Considered**:
  1. Dual theme (Dark & Light) via CSS variables, Dark mode as default (Recommended).
  2. Dark mode only.
  3. Light mode only.
- **Decision**: Option 1. Support both Dark and Light themes using semantic CSS variables in `tokens.css`, with Dark mode as the default.
- **Rationale**: Modern API testing tools (Postman, Bruno, Insomnia) default to dark surfaces for prolonged technical sessions, while supporting light mode for accessibility compliance.
- **Consequences**: All tokens in `tokens.css` must provide explicit, high-contrast values for both `:root` (dark default) and `[data-theme="light"]`.

---

### DEC-003: Design Token Baseline & Designer Collaboration
- **Date**: 2026-10-24
- **Related Task**: TASK-001
- **Question**: How should design tokens be established prior to receiving formal assets from Hamdi Mohamed (UI/UX)?
- **Options Considered**:
  1. Draft comprehensive engineering tokens based on modern developer tool best practices and refine upon designer delivery (Recommended).
  2. Block frontend design until Figma assets are finalized.
- **Decision**: Option 1. Establish an engineering baseline in `tokens.css`, `tailwind.preset.js`, and `reference.html`. Reconcile tokens with Hamdi's Figma designs once delivered.
- **Rationale**: Enables immediate frontend scaffolding and prototyping without creating blockers.
- **Consequences**: Any future token adjustments will be managed via the `/update-tokens` workflow and recorded as subsequent DECs.

---

### DEC-004: UI Component Architecture
- **Date**: 2026-10-24
- **Related Task**: TASK-001
- **Question**: Which component library architecture should the frontend adopt?
- **Options Considered**:
  1. Headless primitives (Radix UI / `@radix-ui/*`) styled via Tailwind CSS preset + Lucide React (Recommended).
  2. Tailwind CSS pure custom without headless primitives.
  3. Full-featured component library (MUI / Mantine).
- **Decision**: Option 1. Headless UI primitives (Radix UI) combined with Tailwind CSS preset and Lucide React icons.
- **Rationale**: Provides uncompromised accessibility (keyboard navigation, focus trapping, ARIA roles) without styling constraints or bundle bloat, ensuring 100% adherence to our tokens.
- **Consequences**: Primitives are wrapped inside `src/components/ui/` enforcing the 36px control metric.

---

### DEC-005: Target Devices & Breakpoint Strategy
- **Date**: 2026-10-24
- **Related Task**: TASK-001
- **Question**: What viewports and breakpoint conventions should be supported?
- **Options Considered**:
  1. Desktop-first (1280px+ / 1440px+) with a single responsive shell breakpoint at 900px (Recommended).
  2. Mobile-first with ad-hoc breakpoints.
- **Decision**: Option 1. Desktop-first optimization with a clean responsive transition at `900px` (`min-[901px]:...` for desktop shell, `<=900px` for mobile drawer/stacked layout).
- **Rationale**: Dense technical layouts (API specifications, parameter trees, execution logs, JSON diffs) require desktop canvas space. A single shell breakpoint eliminates layout jitter.
- **Consequences**: Ad-hoc `sm:` or `md:` container switches are disallowed; layouts strictly pivot at 900px.

---

### DEC-006: Core Technical Stack & State Management
- **Date**: 2026-10-24
- **Related Task**: TASK-001
- **Question**: Which core libraries should power routing, data fetching, forms, and testing?
- **Options Considered**:
  1. React 19/18 + Vite + TanStack Query v5 + Zustand + React Hook Form + Zod + Vitest + MSW (Recommended).
  2. Alternative stack.
- **Decision**: Option 1. Vite SPA architecture with TanStack Query v5 for server state, Zustand for client UI/execution state, React Hook Form + Zod for validation, Vitest + MSW for testing.
- **Rationale**: High performance, strict TypeScript support, excellent developer experience, and decoupling of server cache from client UI state.
- **Consequences**: API calls must run through TanStack Query hooks; tests run via Vitest.

---

### DEC-007: Project-Wide UI/UX Conventions Seed
- **Date**: 2026-10-24
- **Related Task**: TASK-001
- **Question**: What foundational metrics and interaction conventions should govern all UI pages?
- **Options Considered**:
  1. Approved baseline: 36px control metric, `--color-primary` border focus, 6px/10px/14px radii, tabular numbers, domain test-state tokens (Recommended).
  2. Page-local custom metrics.
- **Decision**: Option 1. Codify standard interaction rules in `docs/conventions/UI_CONVENTIONS.md`.
- **Rationale**: Guarantees consistency across every screen and eliminates arbitrary styling decisions.
- **Consequences**: Reviewer and Quality stages enforce the 36px metric and token rules as build blockers.

---

### DEC-008: Page Pipeline Roadmap
- **Date**: 2026-10-24
- **Related Task**: TASK-001
- **Question**: In what order should frontend views be designed and built?
- **Options Considered**:
  1. 1. Import Spec -> 2. Endpoint Explorer -> 3. Generated Tests Review/Edit -> 4. Run Configuration & Live View -> 5. Results & Failure Analysis (Recommended).
  2. Alternative sequence.
- **Decision**: Option 1. Follow the natural domain workflow: Import -> Explore -> Review -> Execute -> Analyze.
- **Rationale**: Matches the platform workflow outlined in `README.MD` and allows progressive integration with backend contracts.
- **Consequences**: First feature task following TASK-001/TASK-002 will be the Import Spec pipeline.

---

### DEC-009: Git Branch Strategy for TASK-001
- **Date**: 2026-10-24
- **Related Task**: TASK-001
- **Question**: On which branch should TASK-001 be executed?
- **Options Considered**:
  1. Continue on the active `chore/frontend-agent-setup` branch (Recommended).
  2. Create a new branch `chore/fe-setup`.
- **Decision**: Option 1. Continue on `chore/frontend-agent-setup` and merge via PR upon Gate G3 approval.
- **Rationale**: Avoids branch fragmentation and directly fulfills the purpose of the checked-out branch.
- **Consequences**: Commits are made directly on `chore/frontend-agent-setup`.

---

### DEC-010: Bootstrap Commit & Scaffolding Strategy
- **Date**: 2026-10-24
- **Related Task**: TASK-001
- **Question**: How should scaffolding files be committed?
- **Options Considered**:
  1. Structured Conventional Commits strictly scoped to `frontend/` (Recommended).
  2. Single bulk commit.
- **Decision**: Option 1. Structured Conventional Commits (`chore:`, `docs:`) with explicit `frontend/` staging paths.
- **Rationale**: Ensures transparent history and strict adherence to the scope lock rule.
- **Consequences**: Git staging is executed via `git add frontend/...`, never `git add -A`.

---

### DEC-011: Dependencies and Tooling Stack Selection
- **Date**: 2026-10-25
- **Related Task**: TASK-002
- **Question**: Which packages and tooling configurations should be installed for Vite, React, TypeScript, styling, state, UI primitives, forms, charts, and API client?
- **Options Considered**:
  1. Vite + React 18 + TypeScript + Tailwind CSS v3 (wired to `design/reference/tailwind.preset.js`) + shadcn/ui / Radix UI primitives + `@tanstack/react-query` v5 + `react-hook-form` + `zod` + `@hookform/resolvers` + `recharts` + `lucide-react` + `openapi-fetch` / `openapi-typescript` + `vitest` + `@testing-library/react` (Approved).
  2. Minimalist manual fetch with custom components.
- **Decision**: Option 1, explicitly requested and approved by Memo (2026-10-25).
- **Rationale**: Combines maximum type safety, accessibility, headless token integration, OpenAPI contract synchronization, and data visualization without reinventing established developer tool utilities.
- **Consequences**: Installed strictly under `frontend/package.json` with `pnpm`. Zero dependencies at the root. All UI primitives must enforce the 36px control metric and design tokens.

---

### DEC-012: Landing Page Visual Identity Alignment
- **Date**: 2026-11-17
- **Related Task**: TASK-003
- **Question**: How should the frontend design system reflect the official landing page brand identity (`https://api-test-pilot-landing.lovable.app/`)?
- **Options Considered**:
  1. Scrape and extract exact design tokens (Obsidian canvas `#07080d`, Electric Azure `#518eff`, Electric Violet `#8d5ef9`, Space Grotesk display typography, glows, and card elevations) into `design/reference/tokens.css` and `tailwind.preset.js` (Approved).
  2. Maintain generic Tailwind blue palette.
- **Decision**: Option 1, requested by Memo (2026-11-17).
- **Rationale**: Establishes seamless visual unity between marketing landing page and the web application platform. Gives API Test Pilot its distinctive modern developer-tool aesthetic with dark obsidian surfaces and neon accents.
- **Consequences**: All application pages, base primitives, and prototypes inherit the electric azure/violet glow, Space Grotesk display headings, and high-contrast status colors while adhering to WCAG AA contrast rules.

---

### DEC-013: Hybrid Visual Architecture — Scalar Control Shapes & Typography with Landing Page Palette
- **Date**: 2026-11-17
- **Related Task**: TASK-003
- **Question**: How should UI form controls, shapes, input boxes, typography hierarchy, and shadows be modeled?
- **Options Considered**:
  1. Scrape `https://mohamed1551.runasp.net/scalar/` to adopt Scalar's technical developer tool aesthetics (crisp 4px radius controls, 36px compact form metrics, hairline borders `0.5px`, Inter sans + JetBrains Mono code fonts, pill badges with `rounded-pill` / `rounded-full`, and layered elevation shadows) while strictly retaining the landing page brand color palette (Electric Azure, Electric Violet, Obsidian Canvas, status colors) and landing page Logo/Favicon (Approved).
  2. Maintain generic rounded-md shadcn defaults.
- **Decision**: Option 1, explicitly requested by Memo (2026-11-17).
- **Rationale**: Scalar is the gold standard for developer-facing OpenAPI and API reference documentation. Combining Scalar's engineering ergonomics (hairlines, compact technical inputs, mono badges, clear typography) with the landing page's dark obsidian and electric azure/violet brand identity creates a world-class, purpose-built developer testing interface.
- **Consequences**: `tokens.css` and `tailwind.preset.js` provide `--radius-control: 4px`, `--radius-card: 8px`, `--radius-panel: 12px`, `--radius-pill: 9999px`, `--shadow-scalar-1`, and `--shadow-scalar-2`. Favicon is placed in `public/favicon.svg` and a reusable `<Logo />` component is established in `src/components/ui/Logo.tsx`. All colors remain 100% from the landing page.

---

### DEC-014: Commit & Pull Request Workflow Protocol
- **Date**: 2026-11-17
- **Related Task**: TASK-003 (Governance update)
- **Question**: What protocol must the agent follow regarding code modification review, git committing, and pull request creation?
- **Options Considered**:
  1. Mandatory Pre-Commit Review & Pre-PR Verification Protocol:
     - Never commit immediately after modifying files; wait for Memo to review and adjust.
     - Once branch work completes, draft and present PR details for Memo's review.
     - When Memo says *"اعمل بول ريكويست"*, run final tests first, verify 100% green, then open PR (Approved).
  2. Automatic commit and push immediately after loop green.
- **Decision**: Option 1, explicitly requested and codified by Memo (2026-11-17).
- **Rationale**: Gives Memo complete control and inspection over the git history, code quality, commit staging, and pull request content before anything is sealed in git or pushed to remote pull requests.
- **Consequences**: Codified in `AGENTS.md`, `.agents/rules/core-rules.md`, and `OPERATING_MANUAL.md`. Agent halts after every edit set and waits for Memo's review before committing. PR is only opened after explicit "اعمل بول ريكويست" instruction and passing final tests.


---

### DEC-015: Authentication & Account Management Architecture & Prototype Matrix
- **Date**: 2026-11-17
- **Related Task**: TASK-008
- **Question**: How should the authentication and registration experience be structured, and what backend contracts govern the authentication flow?
- **Options Considered**:
  1. Multi-direction prototype exploration (4 interactive HTML prototypes covering split-screen showcase, obsidian centered glass card, sliding dual-pane deck, and developer bento terminal) interfacing directly with the .NET 10 ASP.NET Core API at `https://mohamed1551.runasp.net` (Approved).
  2. Implement a single hardcoded login form without prototype exploration.
- **Decision**: Option 1, explicitly requested by Memo (2026-11-17).
- **Rationale**: Authentication is a foundational user touchpoint. Generating 4 distinct architectural prototypes allows side-by-side evaluation of layout density, brand storytelling, and ergonomics before committing to React production code. Interfacing directly with the live Scalar OpenAPI 3.1.1 spec (`/api/Auth/login`, `/api/Auth/register`, `/api/Auth/firebase-login`, `/api/Auth/me`) guarantees contract fidelity.
- **Consequences**:
  - `docs/page-specs/auth.md` defines functional requirements and the 5 UI states.
  - `docs/research/auth.md` benchmarks Clerk, Supabase, Linear, Postman, and Vercel.
  - `design/prototypes/auth/` contains `v1.html` through `v4.html`, `index.html`, and `NOTES.md`.
  - Gate GD checkpoint presents directions to Memo in Egyptian Arabic. React implementation starts only after Memo selects the winning direction (`chosen.html`).

---

### DEC-016: Standardizing on shadcn/ui Component Library (TanStack / Vite Setup)
- **Date**: 2026-11-17
- **Related Task**: TASK-008
- **Question**: What component library and primitives framework should the frontend standardize on for all UI building blocks?
- **Options Considered**:
  1. Standardize on shadcn/ui following the TanStack / React / Vite installation guide (`https://ui.shadcn.com/docs/installation/tanstack`), using `components.json` and `pnpm dlx shadcn@latest add <component>` under `src/components/ui/` while enforcing project design tokens (Approved).
  2. Write completely custom hand-coded HTML/React primitives for every component.
  3. Adopt an opinionated pre-bundled UI package like MUI or Mantine.
- **Decision**: Option 1, explicitly requested and directed by Memo (2026-11-17).
- **Rationale**: shadcn/ui provides unstyled, accessible, Radix-based copy-paste components that live directly in the codebase (`src/components/ui/`). This gives 100% control over customization and styling, ensuring seamless harmony with the project's Scalar-inspired design tokens, dark obsidian theme, and 36px control metrics without any external bundle lock-in.
- **Consequences**:
  - `components.json` is configured at the root of `frontend/`.
  - Primitives (`button.tsx`, `card.tsx`, `input.tsx`, `label.tsx`, `checkbox.tsx`, `tabs.tsx`) are established under `src/components/ui/`.
  - Codified in `AGENTS.md`, `.agents/rules/frontend-design.md`, and `UI_CONVENTIONS.md`.

---

### DEC-017: MSW v2 & Frontend-Owned Provisional Contract
- **Date**: 2026-12-22
- **Related Task**: TASK-006
- **Question**: How does the frontend build screens before the backend endpoints exist?
- **Options Considered**:
  1. Write a provisional OpenAPI file from the backend document, generate types from it, and serve it with MSW v2 (Approved as part of the frontend plan).
  2. Wait for the backend to export its OpenAPI document.
  3. MSW v3, which needs Node 22.12 or later while the Dockerfile uses Node 20.
- **Decision**: Option 1. Memo approved the plan with the mock layer; the MSW major version and the provisional file are the agent's proposal, pending Memo's review.
- **Rationale**: Screens are written against the same client and types they will use in production, so switching to the real API means turning the mocks off.
- **Consequences**: New dev dependency `msw`. The YAML must follow the backend document until the backend exports its own. See `docs/architecture/api-contract.md`.

---

### DEC-018: Brand Identity v1.0 & Unmodified shadcn/ui
- **Date**: 2026-12-22
- **Related Task**: TASK-011, TASK-012, TASK-013, TASK-004
- **Question**: Which look, name and component rules does the redesigned frontend follow?
- **Decision**: Directed by Memo (2026-12-22):
  1. Colours come from the Visual Identity Guidelines v1.0. Sizes and shapes come from shadcn/ui.
  2. Library components are used without modification.
  3. The product name in the UI is **Drag API**.
  4. Only the sign-in page has an animation, and only on large screens.
- **Rationale**: One calm, consistent look that follows the brand and stays easy to update from the library.
- **Consequences**:
  - Supersedes the palettes of DEC-012 and DEC-013, and the custom 36px, focus and radius treatments of DEC-007.
  - The guidelines name the product "API test Automation" and ask for an unrotated, single-colour logo. The name and the sign-in animation differ from them by Memo's choice.
  - Prototype: https://claude.ai/artifact/NLJ2VzqkqoG4CWLrTsoME5 (private to Memo).

---

### DEC-019: Import Flow Against the Provisional API
- **Date**: 2026-12-22
- **Related Task**: TASK-004
- **Question**: How does the import page map to the provisional API?
- **Status**: Proposed by the agent, pending Memo's review.
- **Decision**:
  1. The browser reads the document first, so the user sees errors and endpoints at once. The API receives it as `specificationJson`.
  2. Every import creates a new project named after the API, because the design has no project picker.
  3. A link is opened by the browser. Sites that block this need the file to be uploaded.
- **Consequences**: Adding a project picker later changes only `generateTests.ts` and one step.

---

### DEC-020: Encrypted Session Cookie
- **Date**: 2026-12-22
- **Related Task**: TASK-014
- **Question**: Where does the frontend keep the session?
- **Decision**: Memo asked for encrypted cookies (2026-12-22). The session is encrypted with AES-GCM and saved in the `drag_session` cookie (`SameSite=Strict`, `Secure` on HTTPS, 7 days). The key stays in IndexedDB and cannot be exported.
- **Rationale**: The saved token cannot be read from the cookie or used in another browser.
- **Consequences**:
  - Only the backend can hide a token from scripts, with an `HttpOnly` cookie. Until then, a script injected into the page could still use the session. See the request in `TASKS.md`.
  - Browsers without Web Crypto or IndexedDB keep the session in memory only. This includes plain HTTP on any host except localhost.
  - The access token lasts 15 minutes and there is no refresh endpoint yet, so calls that need it fail after that until the next sign-in.
