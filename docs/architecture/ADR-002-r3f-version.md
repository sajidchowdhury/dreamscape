# ADR-002 — React Three Fiber v9 (not v10)

- Status: Accepted (2026-12-27)
- Context: R3F v10 (WebGPU renderer) exists; the client specification pins "React 19 compatible React Three Fiber v9".

## Decision

Use `@react-three/fiber ^9` with `@react-three/drei ^10` (the React 19 compatible pairing) for Phases 0–1.

## Rationale

- The specification mandates v9.
- v9 is the widely deployed WebGL line; the Phase 1 target is broad device compatibility, especially mid-range mobile.
- Revisit v10 (WebGPU + new scheduler) as an ADR amendment at Phase 2, when city assets and higher polygon budgets arrive.

## Consequences

- three.js must be a version inside R3F v9's peer range; the exact trio is pinned together in apps/web/package.json at STEP 5.
