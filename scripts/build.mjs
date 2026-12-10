import { build } from "esbuild";

// Bundle to a single ESM file so the published entry has no extensionless
// relative imports (which Node's ESM resolver rejects). d3 stays external —
// it is a declared dependency, so consumers resolve one copy.
const d3 = ["d3-array", "d3-format", "d3-scale", "d3-shape", "d3-time-format"];

await build({
  entryPoints: ["src/index.ts"],
  bundle: true,
  format: "esm",
  sourcemap: true,
  outfile: "dist/index.js",
  external: d3,
  logLevel: "info",
});
