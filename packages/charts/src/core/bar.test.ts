import { describe, expect, it } from 'vitest'
import { buildBarChart } from './bar'

describe('buildBarChart', () => {
  const cats = ['Jan', 'Feb']
  const series = [
    { key: 'income', values: [100, 120] },
    { key: 'expense', values: [-80, -90] },
  ]

  it('groups bars side by side by default', () => {
    const g = buildBarChart(cats, series, { width: 200, height: 100 })
    const inc = g.bars.find((b) => b.seriesKey === 'income' && b.category === 'Jan')
    const exp = g.bars.find((b) => b.seriesKey === 'expense' && b.category === 'Jan')
    expect(inc?.x).not.toBe(exp?.x)
  })

  it('lays bars out horizontally when asked', () => {
    const g = buildBarChart(
      cats,
      [{ key: 'net', values: [10, 20] }],
      { width: 200, height: 100 },
      { orientation: 'horizontal' },
    )
    const b = g.bars[0]
    expect(b.width).toBeGreaterThan(b.height)
    // horizontal: the category labels sit on the left (yTicks), values at the bottom (xTicks)
    expect(g.yTicks[0].label).toBe('Jan')
  })

  it('stacks bars at the same x on request', () => {
    const g = buildBarChart(cats, series, { width: 200, height: 100 }, { stacked: true })
    const inc = g.bars.find((b) => b.seriesKey === 'income' && b.category === 'Jan')
    const exp = g.bars.find((b) => b.seriesKey === 'expense' && b.category === 'Jan')
    expect(inc?.x).toBe(exp?.x)
    expect(inc?.negative).toBe(false)
    expect(exp?.negative).toBe(true)
  })

  it('caps bar thickness with maxBarWidth, keeping the pair adjacent', () => {
    const vertical = buildBarChart(cats, series, { width: 200, height: 200 }, { maxBarWidth: 10 })
    for (const b of vertical.bars) expect(b.width).toBe(10)

    const horizontal = buildBarChart(
      cats,
      series,
      { width: 200, height: 200 },
      { orientation: 'horizontal', maxBarWidth: 10 },
    )
    const jan = horizontal.bars.filter((b) => b.category === 'Jan')
    expect(jan).toHaveLength(2)
    for (const b of jan) expect(b.height).toBe(10)
    // Grouped pair sits one bar-width apart (no overlap, no gap explosion).
    expect(Math.abs(jan[0].y - jan[1].y)).toBe(10)
  })
})
