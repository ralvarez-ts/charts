// @ralvarez-ts/charts — the d3-based, framework-agnostic chart engine.
//
// Layering: `core/` is pure geometry (d3 math, no DOM/React); `svg/` adapts
// that geometry to SVG markup. A future Canvas or native (Cairo/librsvg)
// adapter consumes the same `core` output.
export * from "./core";
export * from "./svg/render";
