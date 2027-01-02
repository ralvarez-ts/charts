import { describe, expect, it } from "vitest";
import { computeSMA } from "./sma";

describe("computeSMA", () => {
  it("averages real points and aligns to the full key list", () => {
    expect(computeSMA(["a", "b", "c"], [10, 20, 30], ["a", "b", "x", "c"], 2)).toEqual([null, 15, null, 25]);
  });

  it("returns nulls when the window exceeds available points", () => {
    expect(computeSMA(["a", "b"], [10, 20], ["a", "b"], 3)).toEqual([null, null]);
  });

  it("passes values through for window 1 and handles empty inputs", () => {
    expect(computeSMA(["a", "b"], [10, 20], ["a", "gap", "b"], 1)).toEqual([10, null, 20]);
    expect(computeSMA([], [], [], 3)).toEqual([]);
  });
});
