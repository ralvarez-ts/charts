---
title: 'Add Biome to the charts library'
priority: p2
section: charts
topics:
    - lint
    - typescript
---
`charts` builds with `tsc` and type-checks in CI, but has no linter, so the modern JS/TS rules (const, optional chain, template literals, import order) are unchecked.

Current setup:
- 19 TS files; `package.json` scripts `build` and `typecheck`; only `typescript` in devDependencies; `pnpm-lock.yaml`.
- CI (`.github/workflows/ci.yml`) runs `pnpm typecheck`.
- No `biome.json`, ESLint or oxlint configuration.

Proposed change:
1. Add `@biomejs/biome@2.6.9` and a `biome.json` with `files.includes` over `src/` and `scripts/` excluding `dist/`.
2. Add scripts `lint: biome check .` and `lint:fix: biome check --write .`.
3. Add `pnpm lint` to CI next to `pnpm typecheck`.

Done when: `pnpm lint` and `pnpm typecheck` pass in CI and `dist/` is excluded.

Done (2026-12-26): Verified `@biomejs/biome`, `biome.json` (covering `src/**`
and `scripts/**`, excluding `dist/`), `lint`/`lint:fix` scripts, and CI
`pnpm lint` step are already in place. Verified `pnpm lint` (22 files, 0 issues)
and `pnpm typecheck` both exit 0.
