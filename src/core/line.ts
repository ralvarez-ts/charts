import { extent } from "d3-array";
import { format } from "d3-format";
import { scaleLinear, scaleTime } from "d3-scale";
import { area, curveLinear, curveMonotoneX, line } from "d3-shape";
import { timeFormat } from "d3-time-format";
import {
  COMPACT_NUMBER_FORMAT,
  DEFAULT_TICK_COUNT,
  DEFAULT_X_TIME_FORMAT,
  FALLBACK_PADDING_FRACTION,
  FALLBACK_PADDING_MIN,
  MIN_PLOT_DIMENSION,
  VALUE_PADDING_FRACTION,
  Y_TICK_COUNT,
} from "./constants";
import type { Size, Tick } from "./types";

export interface LineDatum {
  date: Date;
  value: number;
  // Optional original key (e.g. a period label) for tooltip/axis formatting.
  key?: string;
}

export type LineCurve = "monotone" | "linear";

export interface LineSeriesInput {
  key: string;
  data: LineDatum[];
  // Only the primary series usually fills; SMA overlays are lines only.
  area?: boolean;
}

export interface LineSeriesGeometry {
  key: string;
  linePath: string;
  areaPath: string;
  // Each visible point carries its source datum, so a tooltip can read the
  // right one even when the series is windowed (zoomed) down to a subset.
  points: { x: number; y: number; datum: LineDatum }[];
}

export interface MultiLineGeometry {
  width: number;
  height: number;
  series: LineSeriesGeometry[];
  xTicks: Tick[];
  yTicks: Tick[];
}

// Single-series shape (kept for the simple case and existing callers).
export interface LineGeometry {
  width: number;
  height: number;
  linePath: string;
  areaPath: string;
  points: { x: number; y: number; datum: LineDatum }[];
  xTicks: Tick[];
  yTicks: Tick[];
}

interface LineOptions {
  yFormat?: (n: number) => string;
  xFormat?: (d: Date) => string;
  // Explicit x-tick source (e.g. the full period series): ticks are placed at
  // evenly-spaced samples of it and labelled with xTickLabel, instead of at
  // d3's time ticks. Lets a time axis read as period labels ("Jul ’26") the
  // same way the bar charts' category axis does.
  xTickData?: LineDatum[];
  xTickLabel?: (d: LineDatum) => string;
  tickCount?: number;
  // Minimum pixels between x labels (default MIN_X_TICK_GAP).
  minTickGap?: number;
  curve?: LineCurve;
  // Visible x window (zoom). Series are filtered to it; the y domain is taken
  // from the visible points, so zooming rescales.
  xDomain?: [Date, Date];
  // Plot insets (px) so axis labels have room outside the plot area.
  padding?: { top?: number; right?: number; bottom?: number; left?: number };
  // Where area fills start: the plot bottom (default) or the zero line (for
  // diverging income/expense areas). The zero line is held inside the plot, so a
  // series that never reaches zero fills to the nearer plot edge.
  baseline?: "bottom" | "zero";
}

// Minimum horizontal distance (px) between two x labels. Five ticks fit a wide
// plot but not a phone-width one, and index-spaced ticks over an uneven time
// axis can land close together near the ends.
export const MIN_X_TICK_GAP = 56;

// Drops ticks that would sit closer than `minGap` to a kept neighbour. Works
// from the right so the newest label always stays (the one readers look for),
// and returns ticks in their original left-to-right order.
export function thinTicks(ticks: Tick[], minGap: number): Tick[] {
  const kept: Tick[] = [];
  for (let i = ticks.length - 1; i >= 0; i--) {
    const t = ticks[i];
    if (!t) continue;
    const prev = kept[kept.length - 1];
    if (!prev || Math.abs(prev.pos - t.pos) >= minGap) kept.push(t);
  }
  return kept.reverse();
}

// Evenly-spaced samples of `data`, labelled via `label` (or the datum's key),
// so a time axis prints period labels rather than arbitrary tick dates.
function dataTicks(
  data: LineDatum[],
  at: (d: Date) => number,
  label: ((d: LineDatum) => string) | undefined,
  tickCount: number,
): Tick[] {
  if (data.length === 0) return [];
  const count = Math.min(tickCount, data.length);
  const step = count > 1 ? (data.length - 1) / (count - 1) : 0;
  const ticks: Tick[] = [];
  const seen = new Set<number>();
  for (let j = 0; j < count; j++) {
    const idx = Math.round(j * step);
    if (seen.has(idx)) continue;
    seen.add(idx);
    const d = data[idx];
    if (!d) continue;
    ticks.push({ pos: at(d.date), label: label ? label(d) : (d.key ?? "") });
  }
  return ticks;
}

// Pure: one or more series sharing one x/y domain (so an SMA overlay lines up
// with the balance line). No SVG, no DOM.
export function buildLineSeries(series: LineSeriesInput[], size: Size, options: LineOptions = {}): MultiLineGeometry {
  const { width, height } = size;
  const all = series.flatMap((s) => s.data);
  if (all.length === 0) return { width, height, series: [], xTicks: [], yTicks: [] };

  const [firstDate, lastDate] = extent(all, (d) => d.date);
  const xDomain =
    options.xDomain ??
    (firstDate !== undefined && lastDate !== undefined ? [firstDate, lastDate] : [new Date(0), new Date(1)]);
  const inset = { top: 0, right: 0, bottom: 0, left: 0, ...options.padding };
  const plotWidth = Math.max(MIN_PLOT_DIMENSION, width - inset.left - inset.right);
  const plotHeight = Math.max(MIN_PLOT_DIMENSION, height - inset.top - inset.bottom);
  const x = scaleTime()
    .domain(xDomain)
    .range([inset.left, inset.left + plotWidth]);
  const visible = series.map((s) => ({
    ...s,
    data: s.data.filter((d) => d.date >= xDomain[0] && d.date <= xDomain[1]),
  }));
  const visibleAll = visible.flatMap((s) => s.data);
  const [loRaw, hiRaw] = extent(visibleAll.length > 0 ? visibleAll : all, (d) => d.value);
  const lo = loRaw ?? 0;
  const hi = hiRaw ?? 0;
  const span = hi - lo;
  const pad =
    span > 0 ? span * VALUE_PADDING_FRACTION : Math.abs(hi) * FALLBACK_PADDING_FRACTION || FALLBACK_PADDING_MIN;
  const y = scaleLinear()
    .domain([lo - pad, hi + pad])
    .nice()
    .range([inset.top + plotHeight, inset.top]);

  const curve = options.curve === "linear" ? curveLinear : curveMonotoneX;
  const lineGen = line<LineDatum>()
    .x((d) => x(d.date))
    .y((d) => y(d.value))
    .curve(curve);
  // The zero line is outside the plot when every visible value is on one side of
  // it; an area closed there would be painted over whatever sits above or below
  // the plot, so the base is held to the plot's own edges.
  const plotBottom = inset.top + plotHeight;
  const areaBase = options.baseline === "zero" ? Math.min(Math.max(y(0), inset.top), plotBottom) : plotBottom;
  const areaGen = area<LineDatum>()
    .x((d) => x(d.date))
    .y0(areaBase)
    .y1((d) => y(d.value))
    .curve(curve);

  const yFormat = options.yFormat ?? ((n: number) => format(COMPACT_NUMBER_FORMAT)(n));
  const xFormat = options.xFormat ?? timeFormat(DEFAULT_X_TIME_FORMAT);
  const tickCount = options.tickCount ?? DEFAULT_TICK_COUNT;

  const tickData = options.xTickData?.filter((d) => d.date >= xDomain[0] && d.date <= xDomain[1]);

  return {
    width,
    height,
    series: visible.map((s) => ({
      key: s.key,
      linePath: lineGen(s.data) ?? "",
      areaPath: s.area ? (areaGen(s.data) ?? "") : "",
      points: s.data.map((d) => ({ x: x(d.date), y: y(d.value), datum: d })),
    })),
    xTicks: thinTicks(
      tickData && tickData.length > 0
        ? dataTicks(tickData, x, options.xTickLabel, tickCount)
        : x.ticks(tickCount).map((t) => ({ pos: x(t), label: xFormat(t) })),
      options.minTickGap ?? MIN_X_TICK_GAP,
    ),
    yTicks: y.ticks(Y_TICK_COUNT).map((t) => ({ pos: y(t), label: yFormat(t) })),
  };
}

export function buildLineChart(data: LineDatum[], size: Size, options: LineOptions = {}): LineGeometry {
  const g = buildLineSeries([{ key: "main", data, area: true }], size, options);
  const main = g.series[0];
  return {
    width: g.width,
    height: g.height,
    linePath: main?.linePath ?? "",
    areaPath: main?.areaPath ?? "",
    points: main?.points ?? [],
    xTicks: g.xTicks,
    yTicks: g.yTicks,
  };
}
