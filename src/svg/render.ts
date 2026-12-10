import type { CandleGeometry, LineGeometry } from "../core";
import { roundTo } from "../core/constants";

// The SVG adapter: pure geometry -> an SVG string. No DOM, no React, so it can
// also be handed to librsvg (native) or injected anywhere. A Canvas/Cairo
// adapter would consume the same geometry objects.

const n = (v: number) => roundTo(v);

export function lineChartSvg(g: LineGeometry): string {
  const parts = [
    `<svg viewBox="0 0 ${n(g.width)} ${n(g.height)}" width="${n(g.width)}" height="${n(g.height)}" preserveAspectRatio="none" role="img">`,
    `<path class="chart-area" d="${g.areaPath}" />`,
    `<path class="chart-line" d="${g.linePath}" vector-effect="non-scaling-stroke" />`,
    "</svg>",
  ];
  return parts.join("");
}

export function candleChartSvg(g: CandleGeometry): string {
  const parts = [
    `<svg viewBox="0 0 ${n(g.width)} ${n(g.height)}" width="${n(g.width)}" height="${n(g.height)}" preserveAspectRatio="none" role="img">`,
  ];
  for (const c of g.candles) {
    parts.push(
      `<line class="candle-wick" x1="${n(c.x)}" y1="${n(c.wickTop)}" x2="${n(c.x)}" y2="${n(c.wickBottom)}" vector-effect="non-scaling-stroke" />`,
    );
    parts.push(
      `<rect class="candle ${c.up ? "candle-up" : "candle-down"}" x="${n(c.x - c.width / 2)}" y="${n(c.bodyY)}" width="${n(c.width)}" height="${n(c.bodyH)}" />`,
    );
  }
  parts.push("</svg>");
  return parts.join("");
}
