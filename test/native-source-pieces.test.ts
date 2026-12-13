import { describe, expect, it } from 'vitest'
import { sourcePieces } from '../src/native/source-pieces.ts'

const text = (pieces: ReturnType<typeof sourcePieces>): string =>
  pieces.map((p) => (typeof p === 'string' ? p : p.text)).join('')

describe('sourcePieces', () => {
  it('keeps every character, and only coloured tokens are pieces of their own', () => {
    const code = 'const n = parse("x") + 42 // note\nreturn n'
    const pieces = sourcePieces(code, 'ts', 100)
    expect(text(pieces)).toBe(code)
    expect(pieces.filter((p) => typeof p !== 'string').map((p) => p.kind)).toEqual([
      'keyword',
      'func',
      'string',
      'number',
      'comment',
      'keyword',
    ])
    // Plain runs, line breaks included, are joined: one string between two coloured tokens.
    expect(pieces.some((p, i) => typeof p === 'string' && typeof pieces[i + 1] === 'string')).toBe(
      false,
    )
  })

  it('shows a text with more coloured tokens than the phone lays out in time as one plain piece', () => {
    const code = Array.from({ length: 400 }, (_, i) => `line ${i} of the file for 2 checks`).join(
      '\n',
    )
    expect(sourcePieces(code, undefined, 1000)).toEqual([code])
    // The same text within the limit is coloured.
    expect(sourcePieces(code, undefined, 5000).some((p) => typeof p !== 'string')).toBe(true)
  })

  it('a text without anything to colour is one plain piece', () => {
    expect(sourcePieces('just words\nand more', 'ts', 100)).toEqual(['just words\nand more'])
  })
})
