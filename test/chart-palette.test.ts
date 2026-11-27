// The chart palette (#595): eight slots per theme, each one its own colour, seen on the
// surfaces a chart sits on.
import { describe, expect, it } from 'vitest'
import { contrastRatio, tokens } from '../src/tokens/index.ts'
import type { ColorToken } from '../src/tokens/index.ts'

const SLOTS = Array.from({ length: 8 }, (_, index) => `chart${index + 1}` as ColorToken)

describe.each(['light', 'dark'] as const)('%s theme: chart series', (theme) => {
  const palette = tokens[theme]
  it('has eight different colours', () => {
    expect(new Set(SLOTS.map((slot) => palette[slot])).size).toBe(8)
  })
  it('the first series is the brand colour', () => {
    expect(palette.chart1).toBe(palette.primary)
  })
  it.each(SLOTS)('%s is seen on the page and on a card', (slot) => {
    // Light warm hues cannot reach 3:1 on white without turning brown: a chart labels them.
    const floor = theme === 'dark' ? 3 : 2
    for (const surface of ['background', 'card'] as ColorToken[])
      expect(contrastRatio(palette[slot], palette[surface])).toBeGreaterThanOrEqual(floor)
  })
})
