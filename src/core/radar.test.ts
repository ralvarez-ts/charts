import { describe, expect, it } from "vitest";
import { buildRadar } from "./radar";

describe("buildRadar", () => {
  it("builds axes, rings and one polygon per series", () => {
    const axes = [
      { key: "a", label: "A", max: 100 },
      { key: "b", label: "B", max: 100 },
      { key: "c", label: "C", max: 100 },
    ];
    const g = buildRadar(
      axes,
      [
        { key: "income", values: [100, 0, 50] },
        { key: "expense", values: [0, 80, 0] },
      ],
      { width: 300, height: 300 },
    );
    expect(g.axes).toHaveLength(3);
    expect(g.rings).toHaveLength(4);
    expect(g.series).toHaveLength(2);
    expect(g.series[0].dots[0].y).toBeLessThan(g.cy); // axis A points up
  });
});
