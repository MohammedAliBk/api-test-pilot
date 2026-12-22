# API Contract (Provisional)

The backend does not export an OpenAPI document for its planned endpoints yet. Until it does, the frontend builds against `api-contract.provisional.yaml` in this folder.

## Sources

1. `backend/BACKEND_DOCUMENTATION.md`, sections 3.2 to 3.6. Paths, bodies and status codes come from here. All of these endpoints are marked **Planned**.
2. The backend Domain entities and enums, for fields the document leaves out.

## Gaps

The UI needs these endpoints and the backend document does not describe them. They carry `x-frontend-gap: true` in the YAML.

| Endpoint | Needed by |
|---|---|
| `GET /api/projects/{projectId}/test-suites` | Test cases |
| `GET /api/test-suites/{suiteId}/scenarios` | Test cases, live run |
| `GET /api/projects/{projectId}/test-runs` | Test runs, reports, overview |

Two more assumptions to confirm with the backend:

- Enums travel as strings (`"Passed"`), as the document shows.
- A run is followed by polling `GET /api/test-runs/{runId}`.

## Not covered

File upload (multipart) for the specification import, environment variables, and manual test cases. Add each one with the screen that needs it.

## How it fits together

| Path | Role |
|---|---|
| `docs/architecture/api-contract.provisional.yaml` | The contract |
| `src/lib/api/schema.gen.ts` | Types generated from it. Do not edit. |
| `src/lib/api/` | Typed client (`apiClient`) and type aliases |
| `src/mocks/` | MSW handlers over an in-memory database with sample data |

## Working with mocks

- Set `VITE_ENABLE_MOCKS=true` in `.env` and run `pnpm dev`. Auth requests still go to the real backend.
- Mocks never load in a production build.
- Data resets on page reload. A mock run takes about 3.5 seconds.
- An uploaded document is parsed and gets its own endpoints and tests. Importing from a URL returns the sample endpoints.

## Changing the contract

1. Edit the YAML.
2. Run `pnpm openapi:generate`.
3. Fix the type errors in `src/mocks/` and the screens, then run `pnpm build` and `pnpm test`.

When the backend exports its own document, point `openapi:generate` at it and delete the YAML.
