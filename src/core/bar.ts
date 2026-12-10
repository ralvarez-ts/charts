import { format } from "d3-format";
import { scaleBand, scaleLinear } from "d3-scale";
import { curveMonotoneX, line } from "d3-shape";
import {
  BAR_INNER_PADDING,
  BAR_OUTER_PADDING,
  COMPACT_NUMBER_FORMAT,
  FALLBACK_PADDING_FRACTION,
  FALLBACK_PADDING_MIN,
  MIN_MARK_SIZE,
  MIN_PLOT_DIMENSION,
  VALUE_PADDING_FRACTION,
  Y_TICK_COUNT,
} from "./constants";
import { MIN_X_TICK_GAP, thinTicks } from "./line";
import type { Size, Tick } from "./types";

export interface BarSeriesInput {
  key: string;
  values: (number | null)[];
}

export interface BarRect {
  seriesKey: string;
  category: string;
  // Category index (for per-value colours).
  index: number;
  x: number;
  y: number;
  width: number;
  height: number;
  negative: boolean;
}

export interface BarChartGeometry {
  width: number;
  height: number;
  bars: BarRect[];
  linePath: string;
  // Bottom axis (categories when vertical, values when horizontal).
  xTicks: Tick[];
  // Left axis (values when vertical, categories when horizontal).
  yTicks: Tick[];
  // Every category's centre along its axis, in category order. The labelled ticks above
  // are thinned when crowded, so anything that maps a position back to a category
  // (hover, a tooltip) must use this, not the ticks.
  categories: Tick[];
}

interface BarOptions {
  // Optional line over the category centres (e.g. a net line).
  line?: BarSeriesInput;
  yFormat?: (n: number) => string;
  xFormat?: (c: string) => string;
  padding?: { top?: number; right?: number; bottom?: number; left?: number };
  // Stacked: every series shares the category x (income up, expense down).
  stacked?: boolean;
  // Vertical (default) or horizontal bars.
  orientation?: "vertical" | "horizontal";
  // Cap the thickness of each bar (grouped bars are centred in their band
  // afterwards). Keeps a short list of categories from drawing slabs.
  maxBarWidth?: number;
  // Reserve the category axis for at least this many slots: fewer categories
  // leave an empty region rather than stretching across the plot.
  minMarks?: number;
  // Minimum pixels between category labels along the axis; labels that would sit
  // closer are dropped (the newest is kept). Defaults to MIN_X_TICK_GAP across a
  // vertical chart and MIN_Y_TICK_GAP down a horizontal one.
  minTickGap?: number;
  // Minimum pixels between the value labels along the bottom of a horizontal chart.
  // The scale is asked for fewer ticks instead of dropping some afterwards, so zero
  // and the round steps stay. Defaults to MIN_VALUE_TICK_GAP; a vertical chart's
  // value axis runs down the plot and is not affected.
  minValueTickGap?: number;
}

// Category labels stacked down the left of a horizontal chart only need a line of text.
export const MIN_Y_TICK_GAP = 16;

// A value label such as "$10K" is about 40px wide; this leaves room between two.
export const MIN_VALUE_TICK_GAP = 64;

// Pure: grouped bars per category (positive up/right, negative down/left),
// with an optional line overlay. No SVG, no DOM.
export function buildBarChart(
  categories: string[],
  series: BarSeriesInput[],
  size: Size,
  options: BarOptions = {},
): BarChartGeometry {
  const { width, height } = size;
  if (categories.length === 0) {
    return { width, height, bars: [], linePath: "", xTicks: [], yTicks: [], categories: [] };
  }

  const horizontal = options.orientation === "horizontal";
  const inset = { top: 0, right: 0, bottom: 0, left: 0, ...options.padding };
  const plotWidth = Math.max(MIN_PLOT_DIMENSION, width - inset.left - inset.right);
  const plotHeight = Math.max(MIN_PLOT_DIMENSION, height - inset.top - inset.bottom);

  const barValues = series.flatMap((s) => s.values).filter((v): v is number => v != null);
  const lineValues = (options.line?.values ?? []).filter((v): v is number => v != null);
  const all = [...barValues, ...lineValues];
  const lo = Math.min(0, ...all);
  const hi = Math.max(0, ...all);
  const pad = (hi - lo) * VALUE_PADDING_FRACTION || Math.abs(hi) * FALLBACK_PADDING_FRACTION || FALLBACK_PADDING_MIN;

  const usedFrac = options.minMarks ? Math.min(1, categories.length / options.minMarks) : 1;
  const band = scaleBand<string>()
    .domain(categories)
    .range(
      horizontal ? [inset.top, inset.top + plotHeight * usedFrac] : [inset.left, inset.left + plotWidth * usedFrac],
    )
    .paddingInner(BAR_INNER_PADDING)
    .paddingOuter(BAR_OUTER_PADDING);
  const value = scaleLinear()
    .domain([lo < 0 ? lo - pad : 0, hi + pad])
    .nice()
    .range(horizontal ? [inset.left, inset.left + plotWidth] : [inset.top + plotHeight, inset.top]);

  const bandSize = band.bandwidth();
  const rawSub = options.stacked ? bandSize : bandSize / Math.max(1, series.length);
  const subSize = options.maxBarWidth ? Math.min(rawSub, options.maxBarWidth) : rawSub;
  const groupSize = options.stacked ? subSize : subSize * series.length;
  const zero = value(0);
  const bars: BarRect[] = [];
  categories.forEach((category, ci) => {
    const b0 = band(category) ?? (horizontal ? inset.top : inset.left);
    const groupStart = b0 + (bandSize - groupSize) / 2;
    series.forEach((s, si) => {
      const v = s.values[ci];
      if (v == null) return;
      const vv = value(v);
      const offset = options.stacked ? groupStart : groupStart + si * subSize;
      bars.push({
        seriesKey: s.key,
        category,
        index: ci,
        x: horizontal ? Math.min(zero, vv) : offset,
        y: horizontal ? offset : Math.min(zero, vv),
        width: horizontal ? Math.max(MIN_MARK_SIZE, Math.abs(vv - zero)) : Math.max(MIN_MARK_SIZE, subSize),
        height: horizontal ? Math.max(MIN_MARK_SIZE, subSize) : Math.max(MIN_MARK_SIZE, Math.abs(vv - zero)),
        negative: v < 0,
      });
    });
  });

  let linePath = "";
  if (options.line && !horizontal) {
    const points = categories
      .map((category, ci) => ({
        x: (band(category) ?? 0) + bandSize / 2,
        value: options.line?.values[ci],
      }))
      .filter((p): p is { x: number; value: number } => p.value != null)
      .map((p) => ({ x: p.x, y: value(p.value) }));
    linePath =
      line<{ x: number; y: number }>()
        .x((p) => p.x)
        .y((p) => p.y)
        .curve(curveMonotoneX)(points) ?? "";
  }

  const yFormat = options.yFormat ?? ((n: number) => format(COMPACT_NUMBER_FORMAT)(n));
  const catLabel = (c: string) => (options.xFormat ? options.xFormat(c) : c);
  const allCategories: Tick[] = categories.map((c) => ({
    pos: (band(c) ?? 0) + bandSize / 2,
    label: catLabel(c),
  }));
  const catTicks = thinTicks(allCategories, options.minTickGap ?? (horizontal ? MIN_Y_TICK_GAP : MIN_X_TICK_GAP));
  // Along a horizontal chart the value labels sit side by side, so how many fit
  // depends on the plot's width; down a vertical one they stack and Y_TICK_COUNT is fine.
  const valueTickCount = horizontal
    ? Math.max(2, Math.min(Y_TICK_COUNT, Math.floor(plotWidth / (options.minValueTickGap ?? MIN_VALUE_TICK_GAP))))
    : Y_TICK_COUNT;
  const valueTicks: Tick[] = value.ticks(valueTickCount).map((t) => ({ pos: value(t), label: yFormat(t) }));

  return {
    width,
    height,
    bars,
    linePath,
    xTicks: horizontal ? valueTicks : catTicks,
    yTicks: horizontal ? catTicks : valueTicks,
    categories: allCategories,
  };
}
