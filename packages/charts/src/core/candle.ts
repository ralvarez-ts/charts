import { extent, max, min } from 'd3-array'
import { format } from 'd3-format'
import { scaleLinear, scaleTime } from 'd3-scale'
import { curveMonotoneX, line } from 'd3-shape'
import { timeFormat } from 'd3-time-format'
import type { LineDatum } from './line'
import type { Size, Tick } from './types'

export interface CandleDatum {
  date: Date
  open: number
  high: number
  low: number
  close: number
}

export interface CandleRect {
  x: number
  width: number
  wickTop: number
  wickBottom: number
  bodyY: number
  bodyH: number
  up: boolean
}

export interface CandleOverlayGeometry {
  key: string
  path: string
}

export interface CandleGeometry {
  width: number
  height: number
  candles: CandleRect[]
  overlays: CandleOverlayGeometry[]
  xTicks: Tick[]
  yTicks: Tick[]
}

interface CandleOptions {
  yFormat?: (n: number) => string
  xFormat?: (d: Date) => string
  tickCount?: number
  // Line overlays sharing the candle scales (e.g. SMAs).
  overlays?: { key: string; data: LineDatum[] }[]
  // Body width as a fraction of the per-candle step (Appearance candleWidth):
  // thin 0.4, med 0.6, thick 0.8. Clamped to leave a gutter on dense charts.
  bodyWidthRatio?: number
  // Cap on body width (px): a long interval with few candles otherwise draws
  // slabs. Default 24.
  maxBodyWidth?: number
  // Reserve the plot for at least this many slots: fewer candles leave an
  // empty region rather than stretching.
  minMarks?: number
  // Full period axis (gap-filled). When given, the x domain and step come from
  // it, so gaps between the candles read as empty slots and the candle plot
  // lines up with a band-axis volume chart sharing the same axis.
  xDates?: Date[]
  padding?: { top?: number; right?: number; bottom?: number; left?: number }
}

// Pure: geometry only. Up/down is carried as a boolean, never colour alone.
export function buildCandleChart(
  data: CandleDatum[],
  size: Size,
  options: CandleOptions = {},
): CandleGeometry {
  const { width, height } = size
  const empty: CandleGeometry = {
    width,
    height,
    candles: [],
    overlays: [],
    xTicks: [],
    yTicks: [],
  }
  if (data.length === 0) return empty

  const inset = { top: 0, right: 0, bottom: 0, left: 0, ...options.padding }
  const plotWidth = Math.max(1, width - inset.left - inset.right)
  const plotHeight = Math.max(1, height - inset.top - inset.bottom)

  const axis = options.xDates && options.xDates.length > 0 ? options.xDates : undefined
  const domainDates = axis ?? data.map((d) => d.date)
  const [firstDate, lastDate] = extent(domainDates)
  const count = domainDates.length
  // Reserve the plot for at least minMarks slots: fewer marks leave an empty
  // region on the right instead of stretching across the whole width.
  const usedFrac = options.minMarks && count > 0 ? Math.min(1, count / options.minMarks) : 1
  const usedWidth = plotWidth * usedFrac
  // Pad the domain by half a slot so the first/last bodies don't cross the
  // y-axis or the plot's right edge.
  const first = firstDate ?? new Date(0)
  const last = lastDate ?? new Date(1)
  const domainSpan = last.getTime() - first.getTime()
  const slotMs = count > 1 ? domainSpan / (count - 1) : domainSpan || 1
  const x = scaleTime()
    .domain([new Date(first.getTime() - slotMs / 2), new Date(last.getTime() + slotMs / 2)])
    .range([inset.left, inset.left + usedWidth])
  const lo = min(data, (d) => d.low) ?? 0
  const hi = max(data, (d) => d.high) ?? 0
  const span = hi - lo
  const pad = span > 0 ? span * 0.05 : Math.abs(hi) * 0.1 || 1
  const y = scaleLinear()
    .domain([lo - pad, hi + pad])
    .nice()
    .range([inset.top + plotHeight, inset.top])

  const step = count > 0 ? usedWidth / count : usedWidth
  const ratio = options.bodyWidthRatio ?? 0.6
  const maxBodyWidth = options.maxBodyWidth ?? 24
  // Leave at least a 1px gutter between bodies when the step allows it; on
  // very dense charts (step < 2px) fall back to a solid 1px mark. Cap the
  // width so a long interval with few candles doesn't draw slabs.
  const bodyWidth = Math.max(1, Math.min(step * ratio, Math.max(1, step - 1), maxBodyWidth))
  const yFormat = options.yFormat ?? ((n: number) => format('~s')(n))
  const xFormat = options.xFormat ?? timeFormat('%b %d')
  const tickCount = options.tickCount ?? 5

  const overlays: CandleOverlayGeometry[] = (options.overlays ?? []).map((o) => ({
    key: o.key,
    path:
      line<LineDatum>()
        .x((d) => x(d.date))
        .y((d) => y(d.value))
        .curve(curveMonotoneX)(o.data) ?? '',
  }))

  return {
    width,
    height,
    candles: data.map((d) => {
      const up = d.close >= d.open
      const top = Math.min(y(d.open), y(d.close))
      return {
        x: x(d.date),
        width: bodyWidth,
        wickTop: y(d.high),
        wickBottom: y(d.low),
        bodyY: top,
        bodyH: Math.max(1, Math.abs(y(d.open) - y(d.close))),
        up,
      }
    }),
    overlays,
    xTicks: x.ticks(tickCount).map((t) => ({ pos: x(t), label: xFormat(t) })),
    yTicks: y.ticks(4).map((t) => ({ pos: y(t), label: yFormat(t) })),
  }
}
