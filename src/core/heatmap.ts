import { DAY_MS, DEFAULT_HEATMAP_CELL, DEFAULT_HEATMAP_GAP, HEAT_BUCKET_STEPS } from "./constants";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export interface HeatmapDatum {
  date: string; // YYYY-MM-DD
  value: number;
}

// -3..3: three steps per sign plus an explicit zero (diverging, for a Net
// layer). The adapter maps the bucket to a token colour.
export type HeatBucket = -3 | -2 | -1 | 0 | 1 | 2 | 3;

export interface HeatmapCell {
  date: string;
  col: number;
  row: number;
  value: number;
  bucket: HeatBucket;
}

export interface HeatmapMonth {
  col: number;
  label: string;
}

export interface HeatmapGeometry {
  width: number;
  height: number;
  cell: number;
  gap: number;
  weeks: number;
  cells: HeatmapCell[];
  months: HeatmapMonth[];
}

interface HeatmapOptions {
  cell?: number;
  gap?: number;
}

const pad = (n: number) => String(n).padStart(2, "0");

// Pure: a calendar grid for one year (weeks × weekdays), each day bucketed by
// sign and magnitude. No SVG, no DOM.
export function buildCalendarHeatmap(
  data: HeatmapDatum[],
  year: number,
  options: HeatmapOptions = {},
): HeatmapGeometry {
  const cell = options.cell ?? DEFAULT_HEATMAP_CELL;
  const gap = options.gap ?? DEFAULT_HEATMAP_GAP;
  const byDate = new Map(data.map((d) => [d.date, d.value]));
  const absMax = Math.max(1, ...data.map((d) => Math.abs(d.value)));

  const start = new Date(year, 0, 1);
  const first = new Date(start);
  first.setDate(first.getDate() - first.getDay()); // Sunday on/before Jan 1
  const end = new Date(year, 11, 31);
  const days = Math.round((end.getTime() - first.getTime()) / DAY_MS) + 1;
  const weeks = Math.ceil(days / 7);

  const cells: HeatmapCell[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(first.getTime() + i * DAY_MS);
    if (d.getFullYear() !== year) continue;
    const date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const value = byDate.get(date);
    const magnitude =
      value == null ? 0 : Math.min(HEAT_BUCKET_STEPS, Math.ceil(Math.abs(value) / (absMax / HEAT_BUCKET_STEPS)));
    const bucket = (value == null || value === 0 ? 0 : Math.sign(value) * magnitude) as HeatBucket;
    cells.push({ date, col: Math.floor(i / 7), row: i % 7, value: value ?? 0, bucket });
  }

  const months: HeatmapMonth[] = MONTHS.map((label, m) => {
    const i = Math.round((new Date(year, m, 1).getTime() - first.getTime()) / DAY_MS);
    return { col: Math.floor(i / 7), label };
  });

  return {
    width: weeks * (cell + gap),
    height: 7 * (cell + gap),
    cell,
    gap,
    weeks,
    cells,
    months,
  };
}
