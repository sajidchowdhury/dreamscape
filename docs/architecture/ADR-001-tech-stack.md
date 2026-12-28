# ADR-001 — Technology stack and version policy

- Status: Accepted (2026-12-27)
- Context: the client master specification pins the stack and requires current stable, compatible package versions.

## Decisions

| Layer | Choice | Version constraint | Notes |
|---|---|---|---|
| Backend framework | Laravel | `^13.0` | Current stable major (released 2026-03-17). Requires PHP >= 8.3. |
| PHP | 8.3 / 8.4 in CI | | 8.5 supported upstream |
| Admin | Filament | `^4.0` | Scaffold gate: composer must resolve against Laravel 13. Fallback to Laravel 12.x documented here if incompatible. |
| Auth | Laravel Sanctum | `^4.0 \|\| ^5.0` | SPA cookie mode for the web app. |
| Frontend framework | Next.js | `16.5.x` | App Router, Turbopack default bundler. |
| React | React 19 | `^19.3.0` | |
| 3D | React Three Fiber v9 + drei v10 | (added in Phase 1, STEP 5) | see ADR-002 |
| CSS | Tailwind v4 | `^4` | CSS-first config; tokens via packages/design-tokens |
| Database | MySQL 8 | | automated tests: SQLite in-memory |
| Storage | S3-compatible | | MinIO locally; production bucket in Phase 2 |

## Consequences

- Exact resolved versions are recorded by CI builds; lockfiles (package-lock.json / composer.lock) are committed once the environment allows generating them.
- Dev dependencies use conservative OR-constraints where ecosystem majors may advance.
