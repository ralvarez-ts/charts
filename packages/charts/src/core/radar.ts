import type { Size } from './types'

export interface RadarAxis {
  key: string
  label: string
  max: number
}

export interface RadarSeriesInput {
  key: string
  // One value per axis, in axis order.
  values: number[]
}

export interface RadarGeometry {
  width: number
  height: number
  cx: number
  cy: number
  radius: number
  axes: { key: string; label: string; ex: number; ey: number; lx: number; ly: number }[]
  rings: { level: number; points: string }[]
  series: { key: string; points: string; dots: { x: number; y: number }[] }[]
}

interface RadarOptions {
  rings?: number
  // Fraction of the half-min-dimension used by the web.
  fill?: number
  labelGap?: number
}

// Pure: a radar (spider) web with N axes and one polygon per series. No SVG,
// no DOM.
export function buildRadar(
  axes: RadarAxis[],
  series: RadarSeriesInput[],
  size: Size,
  options: RadarOptions = {},
): RadarGeometry {
  const { width, height } = size
  const cx = width / 2
  const cy = height / 2
  const radius = (Math.min(width, height) / 2) * (options.fill ?? 0.7)
  const rings = options.rings ?? 4
  const labelGap = options.labelGap ?? 16

  const n = axes.length
  const angle = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / Math.max(1, n)

  const axisGeom = axes.map((a, i) => {
    const c = Math.cos(angle(i))
    const s = Math.sin(angle(i))
    return {
      key: a.key,
      label: a.label,
      ex: cx + radius * c,
      ey: cy + radius * s,
      lx: cx + (radius + labelGap) * c,
      ly: cy + (radius + labelGap) * s,
    }
  })

  const ringGeom = Array.from({ length: rings }, (_, ri) => {
    const level = (ri + 1) / rings
    const points = axes
      .map(
        (_, i) =>
          `${(cx + radius * level * Math.cos(angle(i))).toFixed(2)},${(cy + radius * level * Math.sin(angle(i))).toFixed(2)}`,
      )
      .join(' ')
    return { level, points }
  })

  const seriesGeom = series.map((s) => {
    const dots = axes.map((a, i) => {
      const v = a.max > 0 ? Math.min(1, Math.abs(s.values[i] ?? 0) / a.max) : 0
      return { x: cx + radius * v * Math.cos(angle(i)), y: cy + radius * v * Math.sin(angle(i)) }
    })
    return {
      key: s.key,
      points: dots.map((d) => `${d.x.toFixed(2)},${d.y.toFixed(2)}`).join(' '),
      dots,
    }
  })

  return { width, height, cx, cy, radius, axes: axisGeom, rings: ringGeom, series: seriesGeom }
}
