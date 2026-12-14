# @ralvarez-ts/charts

Neutral, framework-agnostic chart engine extracted from `finance-platform`, so
other apps (e.g. `ralvagym`) can reuse it instead of duplicating chart math.

Kit work is tracked in [`../ui/docs/backlog/project.md`](../ui/docs/backlog/project.md).

- `src/core/` — pure geometry builders (`line`, `candle`, `bar`, `heatmap`,
  `radar`, `sma`) returning plain objects; shared numeric defaults in
  `core/constants.ts`.
- `src/svg/` — turns that geometry into SVG markup strings (no DOM). A future
  Canvas/native adapter consumes the same `core` output.
- React/Preact adapters stay in the consuming app.

## Develop

```sh
pnpm install
pnpm test          # vitest (node env)
pnpm build         # tsc declarations + esbuild -> dist/
pnpm typecheck
```

## Publishing

Scoped to GitHub Packages (`@ralvarez-ts`). Set a PAT with `read:packages` /
`write:packages` as `GITHUB_TOKEN` on your user config (never committed):

```sh
pnpm config set //npm.pkg.github.com/:_authToken "$GITHUB_TOKEN"
pnpm publish
```

## Consuming

```sh
pnpm add @ralvarez-ts/charts
```

ESM-only, with type declarations.
