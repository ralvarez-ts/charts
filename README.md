# charts

Neutral, framework-agnostic chart engine extracted from `finance-platform`, so
other apps (e.g. `ralvagym`) can reuse it instead of duplicating chart math.

## Packages

- **`@ralvarezdev/charts`** — pure geometry (`core/`, d3 math, no DOM/React) plus
  an SVG adapter (`svg/`). React/Preact adapters stay in the consuming app.

## Layout

- `core/` — pure geometry builders (`line`, `candle`, `bar`, `heatmap`, `radar`,
  `sma`) returning plain objects.
- `svg/` — turns that geometry into SVG markup strings (no DOM).
- A future Canvas/native adapter consumes the same `core` output.

## Develop

```sh
pnpm install
pnpm test          # vitest (node env)
pnpm build         # tsc -> dist/ (+ .d.ts)
pnpm typecheck
```

## Publishing

Scoped to GitHub Packages (`@ralvarezdev`). Set a PAT with `read:packages` /
`write:packages` as `GITHUB_TOKEN` on your user config (never committed):

```sh
pnpm config set //npm.pkg.github.com/:_authToken "$GITHUB_TOKEN"
pnpm --filter @ralvarezdev/charts publish
```

## Consuming

```sh
pnpm add @ralvarezdev/charts
```

The package is ESM-only and ships type declarations with the source.
