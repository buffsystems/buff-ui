// Small text must read on every surface it is put on (#969, WCAG 1.4.3): the secondary text
// colours against the surfaces of both themes, and each soft pair against its own tint.
import { describe, expect, it } from 'vitest'
import { contrastRatio, tokens } from '../src/tokens/index.ts'
import type { ColorToken } from '../src/tokens/index.ts'

const SURFACES: ColorToken[] = [
  'background',
  'card',
  'popover',
  'muted',
  'muted2',
  'secondary',
  'accent',
  'brandSoft',
  'codeBlockBg',
]
const TEXT: ColorToken[] = ['foreground', 'fg2', 'mutedForeground']
const PAIRS: [ColorToken, ColorToken][] = [
  ['accentForeground', 'accent'],
  ['brandSoftForeground', 'brandSoft'],
  ['successSoftForeground', 'successSoft'],
  ['warningSoftForeground', 'warningSoft'],
  ['destructiveSoftForeground', 'destructiveSoft'],
  ['primaryForeground', 'primary'],
  ['primary', 'background'],
  ['destructive', 'background'],
]

describe.each(['light', 'dark'] as const)('%s theme: non-text', (theme) => {
  const palette = tokens[theme]
  it.each(['background', 'card', 'muted'] as ColorToken[])(
    'a control border is seen on %s (3:1)',
    (surface) => {
      expect(contrastRatio(palette.controlBorder, palette[surface])).toBeGreaterThanOrEqual(3)
    },
  )
  it('a hovered primary button keeps its text readable', () => {
    expect(contrastRatio(palette.primaryForeground, palette.primaryHover)).toBeGreaterThanOrEqual(
      4.5,
    )
  })
})

describe('contrastRatio', () => {
  it('is 21 for black on white and 1 for a colour on itself', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5)
    expect(contrastRatio('#64748b', '#64748b')).toBe(1)
  })
})

describe.each(['light', 'dark'] as const)('%s theme', (theme) => {
  const palette = tokens[theme]

  it.each(TEXT.flatMap((text) => SURFACES.map((surface) => [text, surface] as const)))(
    '%s reads on %s',
    (text, surface) => {
      expect(contrastRatio(palette[text], palette[surface])).toBeGreaterThanOrEqual(4.5)
    },
  )

  it.each(PAIRS)('%s reads on %s', (text, surface) => {
    expect(contrastRatio(palette[text], palette[surface])).toBeGreaterThanOrEqual(4.5)
  })
})
