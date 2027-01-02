import { describe, expect, it } from "vitest";
import { buildBarChart } from "./bar";

describe("buildBarChart", () => {
  const cats = ["Jan", "Feb"];
  const series = [
    { key: "income", values: [100, 120] },
    { key: "expense", values: [-80, -90] },
  ];

  it("groups bars side by side by default", () => {
    const g = buildBarChart(cats, series, { width: 200, height: 100 });
    const inc = g.bars.find((b) => b.seriesKey === "income" && b.category === "Jan");
    const exp = g.bars.find((b) => b.seriesKey === "expense" && b.category === "Jan");
    expect(inc?.x).not.toBe(exp?.x);
  });

  it("lays bars out horizontally when asked", () => {
    const g = buildBarChart(
      cats,
      [{ key: "net", values: [10, 20] }],
      { width: 200, height: 100 },
      { orientation: "horizontal" },
    );
    const b = g.bars[0];
    expect(b.width).toBeGreaterThan(b.height);
    // horizontal: the category labels sit on the left (yTicks), values at the bottom (xTicks)
    expect(g.yTicks[0].label).toBe("Jan");
  });

  it("stacks bars at the same x on request", () => {
    const g = buildBarChart(cats, series, { width: 200, height: 100 }, { stacked: true });
    const inc = g.bars.find((b) => b.seriesKey === "income" && b.category === "Jan");
    const exp = g.bars.find((b) => b.seriesKey === "expense" && b.category === "Jan");
    expect(inc?.x).toBe(exp?.x);
    expect(inc?.negative).toBe(false);
    expect(exp?.negative).toBe(true);
  });

  it("caps bar thickness with maxBarWidth, keeping the pair adjacent", () => {
    const vertical = buildBarChart(cats, series, { width: 200, height: 200 }, { maxBarWidth: 10 });
    for (const b of vertical.bars) expect(b.width).toBe(10);

    const horizontal = buildBarChart(
      cats,
      series,
      { width: 200, height: 200 },
      { orientation: "horizontal", maxBarWidth: 10 },
    );
    const jan = horizontal.bars.filter((b) => b.category === "Jan");
    expect(jan).toHaveLength(2);
    for (const b of jan) expect(b.height).toBe(10);
    // Grouped pair sits one bar-width apart (no overlap, no gap explosion).
    expect(Math.abs(jan[0].y - jan[1].y)).toBe(10);
  });

  it("thins crowded category labels and keeps the newest", () => {
    const cats = Array.from({ length: 24 }, (_, i) => `h${i}`);
    const g = buildBarChart(cats, [{ key: "v", values: cats.map(() => 1) }], { width: 640, height: 100 });

    expect(g.xTicks.length).toBeLessThan(cats.length);
    expect(g.xTicks.at(-1)?.label).toBe("h23");
    // Hover still sees every category.
    expect(g.categories).toHaveLength(cats.length);
    const ticks = g.xTicks;
    for (let i = 1; i < ticks.length; i++) {
      const prev = ticks[i - 1];
      const cur = ticks[i];
      if (!prev || !cur) throw new Error(`no tick at ${i}`);
      expect(cur.pos - prev.pos).toBeGreaterThanOrEqual(56);
    }
  });

  it("keeps every label when they fit", () => {
    const cats = ["a", "b", "c"];
    const g = buildBarChart(cats, [{ key: "v", values: [1, 2, 3] }], { width: 640, height: 100 });

    expect(g.xTicks).toHaveLength(3);
  });

  it("returns empty geometry when there are no categories", () => {
    expect(buildBarChart([], series, { width: 200, height: 100 })).toEqual({
      width: 200,
      height: 100,
      bars: [],
      linePath: "",
      xTicks: [],
      yTicks: [],
      categories: [],
    });
  });

  it("skips null values and reserves minMarks slots", () => {
    const g = buildBarChart(cats, [{ key: "net", values: [100, null] }], { width: 400, height: 100 }, { minMarks: 8 });
    expect(g.bars).toHaveLength(1);
    expect(g.bars[0]?.category).toBe("Jan");
    // Two marks in an 8-slot plot stay in the left quarter.
    expect(g.categories[1]?.pos).toBeLessThan(400 * 0.5);
  });

  it("draws the optional line overlay on vertical charts and omits it on horizontal ones", () => {
    const line = { key: "net", values: [20, 30] };
    const vertical = buildBarChart(cats, series, { width: 200, height: 100 }, { line });
    const horizontal = buildBarChart(cats, series, { width: 200, height: 100 }, { line, orientation: "horizontal" });
    expect(vertical.linePath.startsWith("M")).toBe(true);
    expect(horizontal.linePath).toBe("");
  });

  describe("value ticks on a horizontal chart", () => {
    const net = [{ key: "net", values: [1000, 5000] }];
    const gaps = (ticks: { pos: number }[]) => ticks.slice(1).map((t, i) => t.pos - (ticks[i]?.pos ?? 0));

    it("asks for fewer ticks on a narrow plot so the labels do not collide", () => {
      const narrow = buildBarChart(cats, net, { width: 210, height: 100 }, { orientation: "horizontal" });
      const wide = buildBarChart(cats, net, { width: 900, height: 100 }, { orientation: "horizontal" });
      expect(narrow.xTicks.length).toBeLessThan(wide.xTicks.length);
      expect(Math.min(...gaps(narrow.xTicks))).toBeGreaterThanOrEqual(64);
    });

    it("keeps zero on the axis", () => {
      const g = buildBarChart(cats, net, { width: 210, height: 100 }, { orientation: "horizontal" });
      expect(g.xTicks.some((t) => t.label === "0")).toBe(true);
    });

    it("honours minValueTickGap", () => {
      const tight = buildBarChart(
        cats,
        net,
        { width: 300, height: 100 },
        { orientation: "horizontal", minValueTickGap: 30 },
      );
      const loose = buildBarChart(
        cats,
        net,
        { width: 300, height: 100 },
        { orientation: "horizontal", minValueTickGap: 120 },
      );
      expect(tight.xTicks.length).toBeGreaterThan(loose.xTicks.length);
    });

    it("leaves a vertical chart alone", () => {
      const g = buildBarChart(cats, net, { width: 210, height: 300 });
      expect(g.yTicks.length).toBeGreaterThanOrEqual(4);
    });
  });
});
