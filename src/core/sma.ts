// Simple moving average over real data points, aligned to a (possibly
// gap-filled) key list. Pure and portable — no Date, no DOM.
export function computeSMA(
  realKeys: string[],
  realValues: number[],
  allKeys: string[],
  window: number,
): (number | null)[] {
  const indexByKey = new Map(realKeys.map((k, i) => [k, i]));
  return allKeys.map((key) => {
    const idx = indexByKey.get(key);
    if (idx === undefined || idx < window - 1) return null;
    let sum = 0;
    for (let k = idx - window + 1; k <= idx; k++) sum += realValues[k] ?? 0;
    return sum / window;
  });
}
