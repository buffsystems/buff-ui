// #1197: an unfocused one-line field on Android shows its value from the start.
import { expect, test } from 'vitest'
import { startHeld } from '../src/native/Field.tsx'

test("on Android an unfocused one-line field is held at its start; a focused one is the person's", () => {
  expect(startHeld('android', false, false)).toEqual({ start: 0, end: 0 })
  expect(startHeld('android', true, false)).toBeUndefined()
  expect(startHeld('android', false, true)).toBeUndefined()
})

test('iOS and the web keep their own way', () => {
  expect(startHeld('ios', false, false)).toBeUndefined()
  expect(startHeld('web', false, false)).toBeUndefined()
})
