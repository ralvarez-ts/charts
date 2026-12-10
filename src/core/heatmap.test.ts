import { describe, expect, it } from "vitest";
import { buildCalendarHeatmap } from "./heatmap";

describe("buildCalendarHeatmap", () => {
  it("lays out a full year and buckets by sign", () => {
    const g = buildCalendarHeatmap(
      [
        { date: "2026-01-01", value: 100 },
        { date: "2026-01-02", value: -100 },
        { date: "2026-01-03", value: 0 },
      ],
      2026,
    );
    expect(g.cells).toHaveLength(365);
    expect(g.months).toHaveLength(12);
    const jan1 = g.cells.find((c) => c.date === "2026-01-01");
    const jan2 = g.cells.find((c) => c.date === "2026-01-02");
    const jan3 = g.cells.find((c) => c.date === "2026-01-03");
    expect(jan1?.bucket).toBeGreaterThan(0);
    expect(jan2?.bucket).toBeLessThan(0);
    expect(jan3?.bucket).toBe(0);
  });
});
