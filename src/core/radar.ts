import { DEFAULT_RADAR_FILL, DEFAULT_RADAR_LABEL_GAP, DEFAULT_RADAR_RINGS, roundTo } from "./constants";
import type { Size } from "./types";

// Radar geometry: a full turn, starting at 12 o'clock (up).
const TAU = 2 * Math.PI;
const START_ANGLE = -Math.PI / 2;

export interface RadarAxis {
  key: string;
  label: string;
  max: number;
}

export interface RadarSeriesInput {
  key: string;
  // One value per axis, in axis order.
  values: number[];
}

export interface RadarGeometry {
  width: number;
  height: number;
  cx: number;
  cy: number;
  radius: number;
  axes: { key: string; label: string; ex: number; ey: number; lx: number; ly: number }[];
  rings: { level: number; points: string }[];
  series: { key: string; points: string; dots: { x: number; y: number }[] }[];
}

interface RadarOptions {
  rings?: number;
  // Fraction of the half-min-dimension used by the web.
  fill?: number;
  labelGap?: number;
}

// Pure: a radar (spider) web with N axes and one polygon per series. No SVG,
// no DOM.
export function buildRadar(
  axes: RadarAxis[],
  series: RadarSeriesInput[],
  size: Size,
  options: RadarOptions = {},
): RadarGeometry {
  const { width, height } = size;
  const cx = width / 2;
  const cy = height / 2;
  const radius = (Math.min(width, height) / 2) * (options.fill ?? DEFAULT_RADAR_FILL);
  const rings = options.rings ?? DEFAULT_RADAR_RINGS;
  const labelGap = options.labelGap ?? DEFAULT_RADAR_LABEL_GAP;

  const n = axes.length;
  const angle = (i: number) => START_ANGLE + (i * TAU) / Math.max(1, n);

  const axisGeom = axes.map((a, i) => {
    const c = Math.cos(angle(i));
    const s = Math.sin(angle(i));
    return {
      key: a.key,
      label: a.label,
      ex: cx + radius * c,
      ey: cy + radius * s,
      lx: cx + (radius + labelGap) * c,
      ly: cy + (radius + labelGap) * s,
    };
  });

  const ringGeom = Array.from({ length: rings }, (_, ri) => {
    const level = (ri + 1) / rings;
    const points = axes
      .map(
        (_, i) =>
          `${roundTo(cx + radius * level * Math.cos(angle(i)))},${roundTo(cy + radius * level * Math.sin(angle(i)))}`,
      )
      .join(" ");
    return { level, points };
  });

  const seriesGeom = series.map((s) => {
    const dots = axes.map((a, i) => {
      const v = a.max > 0 ? Math.min(1, Math.abs(s.values[i] ?? 0) / a.max) : 0;
      return { x: cx + radius * v * Math.cos(angle(i)), y: cy + radius * v * Math.sin(angle(i)) };
    });
    return {
      key: s.key,
      points: dots.map((d) => `${roundTo(d.x)},${roundTo(d.y)}`).join(" "),
      dots,
    };
  });

  return { width, height, cx, cy, radius, axes: axisGeom, rings: ringGeom, series: seriesGeom };
}
