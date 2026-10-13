# @ralvarezdev/charts — agent guide

Neutral, framework-agnostic chart engine extracted from `finance-platform` so other apps can reuse it
instead of duplicating chart math. ESM-only, with type declarations.

## Commands

- `pnpm install`, `pnpm test` (Vitest, node env), `pnpm build` (`tsc` → `dist/` + `.d.ts`),
  `pnpm typecheck`

## Layout

- `src/core/` — pure geometry builders (`line`, `candle`, `bar`, `heatmap`, `radar`, `sma`) returning
  plain objects; shared numeric defaults in `core/constants.ts`
- `src/svg/` — turns that geometry into SVG markup strings (no DOM). A future Canvas/native adapter
  consumes the same `core` output
- React/Preact adapters stay in the consuming app

## Publishing

Scoped to GitHub Packages (`@ralvarezdev`). Set a PAT with `read:packages`/`write:packages` as
`GITHUB_TOKEN` on your user config — **never committed**:

```sh
pnpm config set //npm.pkg.github.com/:_authToken "$GITHUB_TOKEN"
pnpm publish
```

No CI workflow exists yet.

## Boundaries

- Keep `core` framework- and DOM-free; adapters are separate packages or live in the consumer.
- Never commit a token or a `publishConfig` auth value.

## Reference

- `README.md`
