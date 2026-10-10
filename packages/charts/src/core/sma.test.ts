import { describe, expect, it } from 'vitest'
import { computeSMA } from './sma'

describe('computeSMA', () => {
  it('averages real points and aligns to the full key list', () => {
    expect(computeSMA(['a', 'b', 'c'], [10, 20, 30], ['a', 'b', 'x', 'c'], 2)).toEqual([
      null,
      15,
      null,
      25,
    ])
  })
})
