import { describe, expect, it } from "vitest";
import { buildLineChart, buildLineSeries, MIN_X_TICK_GAP, thinTicks } from "./line";

const DATA = Array.from({ length: 10 }, (_, i) => ({
  date: new Date(2026, 0, i + 1),
  value: 100 + i * 10,
}));

describe("buildLineChart", () => {
  it("produces path strings, points and ticks", () => {
    const g = buildLineChart(DATA, { width: 300, height: 150 });
    expect(g.linePath.startsWith("M")).toBe(true);
    expect(g.areaPath.startsWith("M")).toBe(true);
    expect(g.points).toHaveLength(10);
    expect(g.xTicks.length).toBeGreaterThan(0);
    expect(g.yTicks.length).toBeGreaterThan(0);
  });

  it("shares one domain across series and honours the linear curve", () => {
    const g = buildLineSeries(
      [
        { key: "main", data: DATA, area: true },
        { key: "sma", data: DATA.map((d) => ({ ...d, value: d.value + 5 })) },
      ],
      { width: 300, height: 150 },
      { curve: "linear" },
    );
    expect(g.series).toHaveLength(2);
    expect(g.series[0].areaPath).not.toBe("");
    expect(g.series[1].areaPath).toBe("");
    expect(g.series[0].linePath).not.toBe(g.series[1].linePath);
  });

  it("filters series to the xDomain window", () => {
    const g = buildLineSeries(
      [{ key: "main", data: DATA, area: true }],
      { width: 300, height: 150 },
      { xDomain: [new Date(2026, 0, 4), new Date(2026, 0, 7)] },
    );
    expect(g.series[0].points).toHaveLength(4);
  });

  it("gives a single-value series a readable y range", () => {
    const g = buildLineChart([{ date: new Date(2026, 0, 1), value: 100 }], {
      width: 300,
      height: 150,
    });
    expect(new Set(g.yTicks.map((t) => t.label)).size).toBeGreaterThan(1);
  });

  it("returns empty geometry for no data", () => {
    const g = buildLineChart([], { width: 300, height: 150 });
    expect(g.linePath).toBe("");
    expect(g.points).toHaveLength(0);
  });

  it("builds x ticks from xTickData, labelled per datum", () => {
    const data = Array.from({ length: 12 }, (_, i) => ({
      date: new Date(2026, i, 1),
      value: i,
      key: `2026-${String(i + 1).padStart(2, "0")}`,
    }));
    const g = buildLineChart(data, { width: 300, height: 150 }, { xTickData: data, xTickLabel: (d) => d.key ?? "" });
    expect(g.xTicks.length).toBeGreaterThan(1);
    expect(g.xTicks[0].label).toBe("2026-01");
    expect(g.xTicks.at(-1)?.label).toBe("2026-12");
    // Points keep their source datum so tooltips survive a zoomed subset.
    expect(g.points[0].datum).toBe(data[0]);
  });
});

describe("x tick thinning", () => {
  const tick = (pos: number) => ({ pos, label: String(pos) });

  it("drops ticks closer than the gap, keeping the rightmost", () => {
    const kept = thinTicks([tick(0), tick(40), tick(100), tick(130), tick(150)], 56);
    // From the right: 150 stays, 130 and 100 are too close, 40 stays, 0 is too close.
    expect(kept.map((t) => t.pos)).toEqual([40, 150]);
    expect(thinTicks([], 56)).toEqual([]);
    expect(thinTicks([tick(10)], 56)).toHaveLength(1);
  });

  it("never leaves two labels closer than the gap, at any width, and keeps the last tick", () => {
    const days = Array.from({ length: 400 }, (_, i) => ({
      date: new Date(2026, 0, 1 + i),
      value: i,
      key: `d${i}`,
    }));
    for (const width of [180, 260, 320, 600, 1200]) {
      const g = buildLineSeries(
        [{ key: "main", data: days }],
        { width, height: 150 },
        { xTickData: days, xTickLabel: (d) => d.key ?? "" },
      );
      const pos = g.xTicks.map((t) => t.pos);
      for (let i = 1; i < pos.length; i++) expect(pos[i] - pos[i - 1]).toBeGreaterThanOrEqual(MIN_X_TICK_GAP);
      expect(g.xTicks.at(-1)?.label).toBe("d399");
    }
  });

  it("shows fewer labels on a narrow plot than a wide one", () => {
    const wide = buildLineChart(DATA, { width: 1000, height: 150 }).xTicks.length;
    const narrow = buildLineChart(DATA, { width: 160, height: 150 }).xTicks.length;
    expect(narrow).toBeLessThan(wide);
  });

  describe("area baseline", () => {
    const pad = { top: 10, right: 5, bottom: 20, left: 30 };
    const size = { width: 300, height: 150 };
    const ys = (path: string) => (path.match(/-?\d+(\.\d+)?/g) ?? []).map(Number).filter((_, i) => i % 2 === 1);
    const negative = DATA.map((d, i) => ({ ...d, value: -100 - i * 10 }));

    it("keeps a zero baseline inside the plot when every value is negative", () => {
      const g = buildLineChart(negative, size, { baseline: "zero", padding: pad });
      const all = ys(g.areaPath);
      expect(Math.min(...all)).toBeGreaterThanOrEqual(pad.top);
      expect(Math.max(...all)).toBeLessThanOrEqual(size.height - pad.bottom);
    });

    it("keeps it inside the plot when every value is positive", () => {
      const g = buildLineChart(DATA, size, { baseline: "zero", padding: pad });
      expect(Math.max(...ys(g.areaPath))).toBeLessThanOrEqual(size.height - pad.bottom);
    });

    it("still closes at zero when the values cross it", () => {
      const mixed = DATA.map((d, i) => ({ ...d, value: (i - 5) * 20 }));
      const g = buildLineChart(mixed, size, { baseline: "zero", padding: pad });
      const bottom = size.height - pad.bottom;
      expect(ys(g.areaPath).some((y) => y > pad.top && y < bottom)).toBe(true);
    });
  });
});
