import { describe, expect, it } from "vitest";
import { buildCandleChart } from "./candle";

describe("buildCandleChart", () => {
  it("marks up vs down and keeps a minimum body height", () => {
    const g = buildCandleChart(
      [
        { date: new Date(2026, 0, 1), open: 100, high: 110, low: 95, close: 108 },
        { date: new Date(2026, 0, 2), open: 108, high: 112, low: 100, close: 102 },
      ],
      { width: 200, height: 120 },
    );
    expect(g.candles).toHaveLength(2);
    expect(g.candles[0].up).toBe(true);
    expect(g.candles[1].up).toBe(false);
    expect(g.candles[0].bodyH).toBeGreaterThanOrEqual(1);
    // y grows downward, so the high sits above the low
    expect(g.candles[0].wickTop).toBeLessThan(g.candles[0].wickBottom);
  });

  it("honours bodyWidthRatio while keeping a gutter on dense charts", () => {
    const data = [
      { date: new Date(2026, 0, 1), open: 100, high: 110, low: 95, close: 108 },
      { date: new Date(2026, 0, 2), open: 108, high: 112, low: 100, close: 102 },
    ];
    const opts = { maxBodyWidth: 1000 };
    const thin = buildCandleChart(data, { width: 200, height: 120 }, { ...opts, bodyWidthRatio: 0.4 });
    const thick = buildCandleChart(data, { width: 200, height: 120 }, { ...opts, bodyWidthRatio: 0.8 });
    expect(thick.candles[0].width).toBeGreaterThan(thin.candles[0].width);
    // A body never fills the whole step, so neighbours stay legible when dense.
    expect(thick.candles[0].width).toBeLessThan(200);
  });

  it("caps the body width so a long interval with few candles is not a slab", () => {
    const data = [
      { date: new Date(2026, 0, 1), open: 100, high: 110, low: 95, close: 108 },
      { date: new Date(2026, 1, 1), open: 108, high: 112, low: 100, close: 102 },
    ];
    const g = buildCandleChart(data, { width: 600, height: 120 }, { maxBodyWidth: 20 });
    expect(g.candles[0].width).toBe(20);
  });

  it("uses xDates for the axis so a gap leaves an empty slot", () => {
    const dates = Array.from({ length: 5 }, (_, i) => new Date(2026, i, 1));
    const data = [
      { date: dates[0], open: 100, high: 110, low: 95, close: 108 },
      { date: dates[4], open: 108, high: 120, low: 100, close: 115 },
    ];
    const g = buildCandleChart(data, { width: 400, height: 120 }, { xDates: dates, maxBodyWidth: 1000 });
    expect(g.candles).toHaveLength(2);
    // 5 slots across 400px = 80px per slot -> body 48, even though the two
    // candles are 4 slots apart.
    expect(g.candles[0].width).toBe(48);
    expect(g.candles[1].x).toBeGreaterThan(g.candles[0].x);
  });

  it("reserves minMarks slots, leaving an empty region", () => {
    const data = [
      { date: new Date(2026, 0, 1), open: 100, high: 110, low: 95, close: 108 },
      { date: new Date(2026, 1, 1), open: 108, high: 112, low: 100, close: 102 },
    ];
    const g = buildCandleChart(data, { width: 800, height: 120 }, { minMarks: 8, maxBodyWidth: 1000 });
    // Two marks in an 8-slot plot sit in the left quarter.
    expect(g.candles[g.candles.length - 1].x).toBeLessThan(800 * 0.5);
    // Body sized to the 8-slot step (800 / 8 = 100) * 0.6.
    expect(g.candles[0].width).toBe(60);
  });

  it("sizes a body from the distance to its nearest neighbour, not the average slot", () => {
    // Two candles a day apart, then one three months on: the average slot is wide, the first pair is tight.
    const data = [
      { date: new Date(2026, 0, 1), open: 100, high: 110, low: 95, close: 108 },
      { date: new Date(2026, 0, 2), open: 108, high: 112, low: 100, close: 102 },
      { date: new Date(2026, 3, 2), open: 102, high: 115, low: 99, close: 110 },
    ];
    const g = buildCandleChart(data, { width: 400, height: 120 }, { maxBodyWidth: 1000 });
    const gap = g.candles[1].x - g.candles[0].x;
    for (const c of g.candles) expect(c.width).toBeLessThan(gap);
    // So the first two never overlap.
    expect(g.candles[0].x + g.candles[0].width / 2).toBeLessThanOrEqual(g.candles[1].x - g.candles[1].width / 2);
  });

  it("returns empty geometry for no data", () => {
    expect(buildCandleChart([], { width: 200, height: 120 })).toEqual({
      width: 200,
      height: 120,
      candles: [],
      overlays: [],
      xTicks: [],
      yTicks: [],
    });
  });

  it("keeps a minimum body height on flat candles and emits overlay paths", () => {
    const d1 = new Date(2026, 0, 1);
    const d2 = new Date(2026, 0, 2);
    const g = buildCandleChart(
      [
        { date: d1, open: 100, high: 100, low: 100, close: 100 },
        { date: d2, open: 100, high: 100, low: 100, close: 100 },
      ],
      { width: 200, height: 120 },
      {
        overlays: [
          {
            key: "sma",
            data: [
              { date: d1, value: 100 },
              { date: d2, value: 100 },
            ],
          },
        ],
      },
    );
    expect(g.candles[0].bodyH).toBe(1);
    expect(g.candles[0].up).toBe(true);
    expect(g.overlays).toHaveLength(1);
    expect(g.overlays[0].key).toBe("sma");
    expect(g.overlays[0].path.startsWith("M")).toBe(true);
  });
});
