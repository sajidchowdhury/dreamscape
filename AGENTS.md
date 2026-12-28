# AGENTS.md — Dreamscape conventions

Ground rules for every contributor (human or AI).

## Non-negotiables

1. Never hardcode property, city or geographic data in frontend components. The Laravel API is the single source of truth; the geo build script (infrastructure/scripts/geo) is the only place raw geo datasets are consumed.
2. Never fabricate geographic data. If a dataset lacks it, omit it and record the gap in docs/geo-sources.md.
3. Keep 3D rendering (apps/web/src/features/world) independent from business logic. Scene modules receive data via props/stores and never fetch business data themselves.
4. A 3D model is never the source of truth for property information.
5. Prototype assets live under apps/web/src/assets/prototype/ and must be visibly labeled as prototypes.
6. No experimental or beta packages without an ADR.

## Structure

- apps/web — Next.js. Feature-first: src/features/<domain>. Shared UI in src/components/ui.
- apps/api — Laravel. Thin controllers -> Services -> Models. API under /api/v1 using API Resources + Form Requests where applicable. Filament resources in app/Filament.
- packages/shared-types — TS types mirroring the API contract; changed together with API Resources.
- packages/api-client — the only place the frontend performs HTTP.
- packages/design-tokens — single source of truth for colors/motion (tokens.css + TS exports).

## Code style

- TypeScript strict; no `any` without a justification comment; domain types live in shared-types.
- Components PascalCase; hooks `use*`; stores `use*Store`; Laravel models singular, tables plural snake_case; PHP via Pint (PSR-12).
- Commits: conventional (`feat:`, `fix:`, `docs:`, `chore:`, `perf:`). PRs target `main`; CI must be green.
- Tests: every API endpoint has a feature test; important frontend utilities get unit tests.

## Phase discipline

- Do not start the next phase before the current gate passes (docs/BUILD-PLAN.md §11).
- Do not load Phase 2 assets (city models, interiors) in the Phase 1 world scene.
