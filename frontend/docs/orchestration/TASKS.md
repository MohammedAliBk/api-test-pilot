# TASKS.md — Frontend Task Registry

This registry tracks all engineering tasks for the API Test Pilot frontend.

---

## 1. Active & Tracked Tasks

| ID | Title | Status | Branch | Version | Created | Updated | Depends on |
|---|---|---|---|---|---|---|---|
| TASK-001 | Frontend Agent Operating System Setup | DONE | chore/frontend-agent-setup | 0.0.1-alpha | 2026-10-24 | 2026-10-25 | None |
| TASK-002 | Base Tooling & Vite Application Bootstrap | DONE | chore/fe-tooling-vite-bootstrap | 0.0.1-alpha | 2026-10-25 | 2026-10-25 | TASK-001 |
| TASK-003 | Brand Identity, Scalar Control Shapes & Design Tokens Alignment | DONE | chore/fe-brand-tokens-sync | 0.0.1-alpha | 2026-11-17 | 2026-11-18 | TASK-002 |
| TASK-008 | Auth Page — Login & Registration Pipeline | DONE | feat/fe-auth-page | 0.0.1-alpha | 2026-11-17 | 2026-11-19 | TASK-003 |
| TASK-009 | Auth Form Pipeline — React Hook Form, Zod & Icon Rules | DONE | feat/fe-auth-form-zod | 0.0.1-alpha | 2026-11-19 | 2026-11-19 | TASK-008 |
| TASK-010 | Home Page & App Shell Pipeline (Sidebar, Legal Pages & Routing) | DONE | feat/fe-home-shell | 0.0.1-alpha | 2026-11-19 | 2026-11-19 | TASK-009 |
| TASK-006 | Mock API (MSW) & Contract Layer | READY_FOR_REVIEW | feat/fe-mock-contract-layer | 0.0.1-alpha | 2026-10-25 | 2026-12-22 | TASK-002 |
| TASK-011 | Brand Theme & App Shell | READY_FOR_REVIEW | feat/fe-brand-shell | 0.0.1-alpha | 2026-12-22 | 2026-12-22 | TASK-010 |
| TASK-012 | Sign-in Redesign | READY_FOR_REVIEW | feat/fe-sign-in-redesign | 0.0.1-alpha | 2026-12-22 | 2026-12-22 | TASK-011 |
| TASK-013 | Legal Pages Redesign | READY_FOR_REVIEW | feat/fe-legal-redesign | 0.0.1-alpha | 2026-12-22 | 2026-12-22 | TASK-011 |
| TASK-004 | Import API Page | READY_FOR_REVIEW | feat/fe-import-api | 0.0.1-alpha | 2026-12-22 | 2026-12-22 | TASK-006, TASK-011 |
| TASK-014 | Registration Fix & Encrypted Session | READY_FOR_REVIEW | fix/fe-auth-session | 0.0.1-alpha | 2026-12-22 | 2026-12-22 | TASK-012 |
| TASK-015 | Test Cases Page | READY_FOR_REVIEW | feat/fe-test-cases | 0.0.1-alpha | 2026-12-22 | 2026-12-22 | TASK-004, TASK-014 |
| TASK-016 | Test Runs Page | READY_FOR_REVIEW | feat/fe-test-runs | 0.0.1-alpha | 2026-12-22 | 2026-12-22 | TASK-015 |

---

## 2. Backlog / Proposed Tasks

These items are proposals awaiting Memo's formal promotion into tracked tasks:

1. **TASK-007: Design Reference Page & Component Primitives**  
   *Scope*: Implement interactive `reference.html` and headless base components (`Button`, `Input`, `Select`, `Dialog`, `StatusBadge`) in `src/components/ui/` adhering to the 36px control metric.  
   *Depends on*: TASK-003.

4. **TASK-005: Page Pipeline — Endpoint Explorer View**  
   *Scope*: Spec, research, 4 prototypes, Gate GD, and React implementation for browsing endpoints, parameters, methods, and schema definitions.  
   *Depends on*: TASK-004.

5. **Make `pnpm type-check` check the source**  
   *Scope*: The root `tsconfig.json` only holds references, so `tsc --noEmit` checks no files. Only `pnpm build` type-checks today. Proposed fix: `tsc -b --noEmit`.  
   *Depends on*: None.

6. **Repair the frontend Dockerfile**  
   *Scope*: The build stage does not copy `public/`, so the favicon and login background are missing from the production image. It also omits `pnpm-workspace.yaml`, so its install command fails under pnpm 12 with `ERR_PNPM_IGNORED_BUILDS`.  
   *Depends on*: None.

---

## 3. Requests to Other Teams

Requests for shared contracts or infrastructure outside `frontend/`:

| Date | Target Team | Service Area | Request Summary | Status |
|---|---|---|---|---|
| 2026-10-24 | Backend (Ahmed Mohamed) | API Contracts | Export generated OpenAPI v3 JSON spec from .NET backend (`Scalar`/`SwaggerGen`) to verify DTO schemas for TestRun, TestCase, and TestResult. | PENDING |
| 2026-10-25 | DevOps (Mohamed Ali, Mohamed Samir) | CI/CD & Docker | Handover guide provided for frontend Dockerfile multi-stage build, Nginx SPA routing, and GitHub Actions CI workflow (see `docs/summaries/DEVOPS_INTEGRATION_HANDOVER.md`). | PENDING |
| 2026-11-18 | Backend (Ahmed Mohamed) | Auth / MediatR & CORS | Fix MediatR DI assembly scanning for `RegisterCommand` and enable CORS preflight (`OPTIONS`) on auth endpoints (Issue [#6](https://github.com/MohammedAliBk/api-test-pilot/issues/6)). Fixes committed to `origin/Init-service` (`de06686`, `a50618e`). Remote database connection in progress. | IN_PROGRESS |
| 2026-12-22 | Backend (Ahmed Mohamed) | API Contracts | Confirm the three list endpoints and two assumptions in `docs/architecture/api-contract.md`, and serialise enums as strings. | PENDING |
| 2026-12-22 | Backend (Ahmed Mohamed) | Auth | Set the session as an `HttpOnly`, `Secure`, `SameSite` cookie, and add `POST /api/auth/refresh` and `POST /api/auth/logout` (DEC-020). | PENDING |
