// The on-screen keyboard's share of the window (#969): what the visual viewport lost, and only that.
import { expect, test } from 'vitest'
import { keyboardInset } from '../src/shared/keyboard.ts'

test('a keyboard is what the visual viewport lost — not a toolbar, not a pinch zoom', () => {
  expect(keyboardInset({ windowHeight: 844, viewHeight: 500, scale: 1 })).toBe(344)
  expect(keyboardInset({ windowHeight: 844, viewHeight: 800, scale: 1 })).toBe(0)
  expect(keyboardInset({ windowHeight: 844, viewHeight: 400, scale: 2 })).toBe(0)
  expect(keyboardInset({ windowHeight: 844, viewHeight: 844, scale: 1 })).toBe(0)
})
