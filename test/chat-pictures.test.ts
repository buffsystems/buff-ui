// #1033: the rule every client shows a chat's pictures by.
import { expect, test } from 'vitest'
import {
  PICTURE_OLD_MAX,
  PICTURE_WHOLE_MAX,
  isPicture,
  isSmallPicture,
  readWholeInstead,
  splitSent,
  tileBox,
  tileRatio,
} from '../src/shared/chat/index.ts'

test('a tile keeps the proportions; a strip is cut to fit; unknown numbers get the placeholder’s', () => {
  expect(tileRatio(1600, 1000)).toBeCloseTo(1.6)
  expect(tileRatio(600, 800)).toBeCloseTo(0.75)
  expect(tileRatio(3000, 300)).toBe(2)
  expect(tileRatio(100, 2000)).toBe(0.6)
  for (const [w, h] of [
    [undefined, undefined],
    [0, 10],
    [10, 0],
    [Number.NaN, 5],
    [-4, 4],
  ] as const)
    expect(tileRatio(w, h)).toBeCloseTo(4 / 3)
  expect(tileBox(1.6, 160)).toEqual({ width: 256, height: 160 })
  expect(tileBox(0.75, 128)).toEqual({ width: 96, height: 128 })
})

test('pictures go together as tiles, other files as cards, each in its order', () => {
  const files = [
    { id: 'a', mime: 'image/png' },
    { id: 'b', mime: 'application/pdf' },
    { id: 'c', mime: 'image/jpeg' },
    { id: 'd', mime: 'text/plain' },
    { id: 'e' },
  ]
  const shown = splitSent(files)
  expect(shown.pictures.map((f) => f.id)).toEqual(['a', 'c'])
  expect(shown.cards.map((f) => f.id)).toEqual(['b', 'd', 'e'])
  expect(isPicture({ mime: 'image/svg+xml' })).toBe(true)
  expect(isPicture({})).toBe(false)
})

test('a picture that did not load is a card in its place among the files', () => {
  const files = [
    { id: 'a', mime: 'image/png' },
    { id: 'b', mime: 'application/pdf' },
    { id: 'c', mime: 'image/jpeg' },
  ]
  const shown = splitSent(files, new Set(['a']))
  expect(shown.pictures.map((f) => f.id)).toEqual(['c'])
  expect(shown.cards.map((f) => f.id)).toEqual(['a', 'b'])
})

test('no preview from the machine: a light file is read whole, a heavy one stays a card', () => {
  expect(readWholeInstead(PICTURE_WHOLE_MAX, false)).toBe(true)
  expect(readWholeInstead(PICTURE_WHOLE_MAX + 1, false)).toBe(false)
  // An earlier engine makes no previews at all: the old rule of three megabytes.
  expect(readWholeInstead(PICTURE_WHOLE_MAX + 1, true)).toBe(true)
  expect(readWholeInstead(PICTURE_OLD_MAX + 1, true)).toBe(false)
  expect(readWholeInstead(0, false)).toBe(false)
})

test('an icon is not stretched over a tile: small on both sides — shown as it is', () => {
  expect(isSmallPicture(32, 32)).toBe(true)
  expect(isSmallPicture(95, 40)).toBe(true)
  // A thin strip is small on one side only: it fills its tile like any picture.
  expect(isSmallPicture(480, 40)).toBe(false)
  expect(isSmallPicture(0, 0)).toBe(false)
})
