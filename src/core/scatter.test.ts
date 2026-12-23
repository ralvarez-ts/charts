import { describe, expect, it } from "vitest";
import { buildScatter, paddedDomain } from "./scatter";

describe("paddedDomain", () => {
  it("pads each side by the fraction of the span", () => {
    expect(paddedDomain(0, 100, 0.1)).toEqual([-10, 110]);
  });

  it("opens a flat side around the value", () => {
    expect(paddedDomain(5, 5)).toEqual([4.5, 5.5]);
    expect(paddedDomain(0, 0)).toEqual([-1, 1]);
  });
});

describe("buildScatter", () => {
  const data = [
    { x: 0, y: 10 },
    { x: 50, y: 20 },
    { x: 100, y: 30 },
  ];
  const size = { width: 300, height: 200 };
  const padding = { left: 50, right: 10, top: 10, bottom: 20 };

  it("places every point inside the plot and keeps its datum", () => {
    const g = buildScatter(data, size, { padding });
    expect(g.points).toHaveLength(3);
    expect(g.points[0]?.datum).toBe(data[0]);
    for (const p of g.points) {
      expect(p.x).toBeGreaterThanOrEqual(padding.left);
      expect(p.x).toBeLessThanOrEqual(size.width - padding.right);
      expect(p.y).toBeGreaterThanOrEqual(padding.top);
      expect(p.y).toBeLessThanOrEqual(size.height - padding.bottom);
    }
  });

  it("inverts y, so a larger value sits higher, and labels the ticks", () => {
    const g = buildScatter(data, size, { xFormat: (n) => `x${n}`, yFormat: (n) => `y${n}` });
    expect(g.points[0]?.y).toBeGreaterThan(g.points[2]?.y ?? 0);
    expect(g.xTicks.length).toBeGreaterThan(1);
    expect(g.xTicks.every((t) => t.label.startsWith("x"))).toBe(true);
    expect(g.yTicks.every((t) => t.label.startsWith("y"))).toBe(true);
  });

  it("survives one point and no points", () => {
    const one = buildScatter([{ x: 1, y: 2 }], size);
    expect(one.points).toHaveLength(1);
    expect(one.xDomain[0]).toBeLessThan(1);
    expect(one.xDomain[1]).toBeGreaterThan(1);

    const none = buildScatter([], size);
    expect(none.points).toEqual([]);
    expect(none.xTicks.length).toBeGreaterThan(0);
  });
});
