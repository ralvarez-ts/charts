import { format } from 'd3-format'
import { scaleBand, scaleLinear } from 'd3-scale'
import { curveMonotoneX, line } from 'd3-shape'
import type { Size, Tick } from './types'

export interface BarSeriesInput {
  key: string
  values: (number | null)[]
}

export interface BarRect {
  seriesKey: string
  category: string
  // Category index (for per-value colours).
  index: number
  x: number
  y: number
  width: number
  height: number
  negative: boolean
}

export interface BarChartGeometry {
  width: number
  height: number
  bars: BarRect[]
  linePath: string
  // Bottom axis (categories when vertical, values when horizontal).
  xTicks: Tick[]
  // Left axis (values when vertical, categories when horizontal).
  yTicks: Tick[]
}

interface BarOptions {
  // Optional line over the category centres (e.g. a net line).
  line?: BarSeriesInput
  yFormat?: (n: number) => string
  xFormat?: (c: string) => string
  padding?: { top?: number; right?: number; bottom?: number; left?: number }
  // Stacked: every series shares the category x (income up, expense down).
  stacked?: boolean
  // Vertical (default) or horizontal bars.
  orientation?: 'vertical' | 'horizontal'
  // Cap the thickness of each bar (grouped bars are centred in their band
  // afterwards). Keeps a short list of categories from drawing slabs.
  maxBarWidth?: number
  // Reserve the category axis for at least this many slots: fewer categories
  // leave an empty region rather than stretching across the plot.
  minMarks?: number
}

// Pure: grouped bars per category (positive up/right, negative down/left),
// with an optional line overlay. No SVG, no DOM.
export function buildBarChart(
  categories: string[],
  series: BarSeriesInput[],
  size: Size,
  options: BarOptions = {},
): BarChartGeometry {
  const { width, height } = size
  if (categories.length === 0) {
    return { width, height, bars: [], linePath: '', xTicks: [], yTicks: [] }
  }

  const horizontal = options.orientation === 'horizontal'
  const inset = { top: 0, right: 0, bottom: 0, left: 0, ...options.padding }
  const plotWidth = Math.max(1, width - inset.left - inset.right)
  const plotHeight = Math.max(1, height - inset.top - inset.bottom)

  const barValues = series.flatMap((s) => s.values).filter((v): v is number => v != null)
  const lineValues = (options.line?.values ?? []).filter((v): v is number => v != null)
  const all = [...barValues, ...lineValues]
  const lo = Math.min(0, ...all)
  const hi = Math.max(0, ...all)
  const pad = (hi - lo) * 0.05 || Math.abs(hi) * 0.1 || 1

  const usedFrac = options.minMarks ? Math.min(1, categories.length / options.minMarks) : 1
  const band = scaleBand<string>()
    .domain(categories)
    .range(
      horizontal
        ? [inset.top, inset.top + plotHeight * usedFrac]
        : [inset.left, inset.left + plotWidth * usedFrac],
    )
    .paddingInner(0.2)
    .paddingOuter(0.1)
  const value = scaleLinear()
    .domain([lo < 0 ? lo - pad : 0, hi + pad])
    .nice()
    .range(horizontal ? [inset.left, inset.left + plotWidth] : [inset.top + plotHeight, inset.top])

  const bandSize = band.bandwidth()
  const rawSub = options.stacked ? bandSize : bandSize / Math.max(1, series.length)
  const subSize = options.maxBarWidth ? Math.min(rawSub, options.maxBarWidth) : rawSub
  const groupSize = options.stacked ? subSize : subSize * series.length
  const zero = value(0)
  const bars: BarRect[] = []
  categories.forEach((category, ci) => {
    const b0 = band(category) ?? (horizontal ? inset.top : inset.left)
    const groupStart = b0 + (bandSize - groupSize) / 2
    series.forEach((s, si) => {
      const v = s.values[ci]
      if (v == null) return
      const vv = value(v)
      const offset = options.stacked ? groupStart : groupStart + si * subSize
      bars.push({
        seriesKey: s.key,
        category,
        index: ci,
        x: horizontal ? Math.min(zero, vv) : offset,
        y: horizontal ? offset : Math.min(zero, vv),
        width: horizontal ? Math.max(1, Math.abs(vv - zero)) : Math.max(1, subSize),
        height: horizontal ? Math.max(1, subSize) : Math.max(1, Math.abs(vv - zero)),
        negative: v < 0,
      })
    })
  })

  let linePath = ''
  if (options.line && !horizontal) {
    const points = categories
      .map((category, ci) => ({
        x: (band(category) ?? 0) + bandSize / 2,
        value: options.line?.values[ci],
      }))
      .filter((p): p is { x: number; value: number } => p.value != null)
      .map((p) => ({ x: p.x, y: value(p.value) }))
    linePath =
      line<{ x: number; y: number }>()
        .x((p) => p.x)
        .y((p) => p.y)
        .curve(curveMonotoneX)(points) ?? ''
  }

  const yFormat = options.yFormat ?? ((n: number) => format('~s')(n))
  const catLabel = (c: string) => (options.xFormat ? options.xFormat(c) : c)
  const catTicks: Tick[] = categories.map((c) => ({
    pos: (band(c) ?? 0) + bandSize / 2,
    label: catLabel(c),
  }))
  const valueTicks: Tick[] = value.ticks(4).map((t) => ({ pos: value(t), label: yFormat(t) }))

  return {
    width,
    height,
    bars,
    linePath,
    xTicks: horizontal ? valueTicks : catTicks,
    yTicks: horizontal ? catTicks : valueTicks,
  }
}
