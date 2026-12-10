import { describe, expect, it } from "vitest";
import { buildCandleChart } from "../core/candle";
import { buildLineChart } from "../core/line";
import { candleChartSvg, lineChartSvg } from "./render";

describe("svg adapter", () => {
  it("renders a line svg with the token classes", () => {
    const g = buildLineChart(
      [
        { date: new Date(2026, 0, 1), value: 1 },
        { date: new Date(2026, 0, 2), value: 3 },
      ],
      { width: 100, height: 50 },
    );
    const svg = lineChartSvg(g);
    expect(svg).toContain("<svg");
    expect(svg).toContain("chart-line");
    expect(svg).toContain('vector-effect="non-scaling-stroke"');
  });

  it("renders candles with up/down classes", () => {
    const g = buildCandleChart([{ date: new Date(2026, 0, 1), open: 1, high: 2, low: 0.5, close: 1.5 }], {
      width: 100,
      height: 50,
    });
    const svg = candleChartSvg(g);
    expect(svg).toContain("candle-up");
    expect(svg).toContain("candle-wick");
  });
});
