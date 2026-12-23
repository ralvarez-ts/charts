import { extent } from "d3-array";
import { scaleLinear } from "d3-scale";
import { DEFAULT_TICK_COUNT, Y_TICK_COUNT } from "./constants";
import type { Size, Tick } from "./types";

export interface ScatterDatum {
  x: number;
  y: number;
  // Optional original key (e.g. a row id) so a tooltip can find the source record.
  key?: string;
}

export interface ScatterPoint {
  x: number;
  y: number;
  datum: ScatterDatum;
}

export interface ScatterGeometry {
  width: number;
  height: number;
  points: ScatterPoint[];
  xTicks: Tick[];
  yTicks: Tick[];
  xDomain: [number, number];
  yDomain: [number, number];
}

interface ScatterOptions {
  xFormat?: (n: number) => string;
  yFormat?: (n: number) => string;
  xTickCount?: number;
  yTickCount?: number;
  // Plot insets (px) so axis labels have room outside the plot area.
  padding?: { top?: number; right?: number; bottom?: number; left?: number };
  // Fraction of the span added around each side, so points never sit on the frame.
  pad?: number;
}

const DEFAULT_PAD = 0.04;

// One side's domain, padded by a fraction of its span. A flat side (every value equal) opens around the value
// instead of collapsing, so one point still lands in the middle of the plot.
export function paddedDomain(a: number, b: number, pad = DEFAULT_PAD): [number, number] {
  if (a === b) {
    const d = Math.abs(a) * 0.1 || 1;
    return [a - d, b + d];
  }
  const d = (b - a) * pad;
  return [a - d, b + d];
}

// Pure: scatter points on two linear scales plus their ticks. No SVG, no DOM.
export function buildScatter(data: ScatterDatum[], size: Size, options: ScatterOptions = {}): ScatterGeometry {
  const { top = 8, right = 8, bottom = 18, left = 52 } = options.padding ?? {};
  const plotW = Math.max(1, size.width - left - right);
  const plotH = Math.max(1, size.height - top - bottom);
  const [x0 = 0, x1 = 1] = extent(data, (d) => d.x);
  const [y0 = 0, y1 = 1] = extent(data, (d) => d.y);

  const x = scaleLinear()
    .domain(paddedDomain(x0, x1, options.pad))
    .nice()
    .range([left, left + plotW]);
  const y = scaleLinear()
    .domain(paddedDomain(y0, y1, options.pad))
    .nice()
    .range([top + plotH, top]);
  const [xa = 0, xb = 1] = x.domain();
  const [ya = 0, yb = 1] = y.domain();

  return {
    width: size.width,
    height: size.height,
    points: data.map((datum) => ({ x: x(datum.x), y: y(datum.y), datum })),
    xTicks: x
      .ticks(options.xTickCount ?? DEFAULT_TICK_COUNT)
      .map((v) => ({ pos: x(v), label: (options.xFormat ?? String)(v) })),
    yTicks: y
      .ticks(options.yTickCount ?? Y_TICK_COUNT)
      .map((v) => ({ pos: y(v), label: (options.yFormat ?? String)(v) })),
    xDomain: [xa, xb],
    yDomain: [ya, yb],
  };
}
