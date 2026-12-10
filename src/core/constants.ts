// Shared numeric defaults for the geometry builders. Each one is a deliberate
// choice, so it gets a name instead of appearing as a bare literal (and can be
// overridden through the per-chart `options`).

// Fraction of the value span added above and below the y domain, so the
// extremes don't sit on the plot edge.
export const VALUE_PADDING_FRACTION = 0.05;

// Fallbacks for a flat series (zero span): pad by this fraction of |max|, with
// a final absolute floor so an all-zero series still gets a usable range.
export const FALLBACK_PADDING_FRACTION = 0.1;
export const FALLBACK_PADDING_MIN = 1;

// A plot area never collapses below this many pixels.
export const MIN_PLOT_DIMENSION = 1;

// Smallest rendered size (px) for a mark (bar thickness, candle body) so a
// near-zero value still draws something.
export const MIN_MARK_SIZE = 1;

// Default axis tick targets when the caller doesn't ask for a count.
export const DEFAULT_TICK_COUNT = 5;
export const Y_TICK_COUNT = 4;

// Default axis/tick formatters.
export const COMPACT_NUMBER_FORMAT = "~s";
export const DEFAULT_X_TIME_FORMAT = "%b %d";

// Bar band padding, as a fraction of the band step.
export const BAR_INNER_PADDING = 0.2;
export const BAR_OUTER_PADDING = 0.1;

// Candle body defaults: width as a fraction of the per-candle step, and a px
// cap so a short interval with few candles doesn't draw slabs.
export const DEFAULT_BODY_WIDTH_RATIO = 0.6;
export const DEFAULT_MAX_BODY_WIDTH = 24;

// Calendar heatmap grid defaults.
export const DAY_MS = 86_400_000;
export const DEFAULT_HEATMAP_CELL = 12;
export const DEFAULT_HEATMAP_GAP = 2;

// Magnitude levels per sign in the diverging heatmap ramp (±3).
export const HEAT_BUCKET_STEPS = 3;

// Radar web defaults.
export const DEFAULT_RADAR_RINGS = 4;
export const DEFAULT_RADAR_FILL = 0.7;
export const DEFAULT_RADAR_LABEL_GAP = 16;

// Decimal places used when rounding coordinates into SVG/path strings.
export const COORD_DECIMALS = 2;

export function roundTo(value: number, decimals: number = COORD_DECIMALS): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}
