// #1010: the drawer opens by a swipe to the right anywhere on a screen with the menu.
import { expect, test } from 'vitest'
import { EDGE, SWIPE_MIN, moveOf, swipeDone, swipeStarts } from '../src/native/drawer-swipe.ts'

test('a sideways swipe to the right starts opening; up and down is a scroll', () => {
  expect(swipeStarts({ x0: 200, dx: 20, dy: 3 }, 'right')).toBe(true)
  expect(swipeStarts({ x0: 200, dx: 20, dy: 15 }, 'right')).toBe(false)
  expect(swipeStarts({ x0: 200, dx: 5, dy: 0 }, 'right')).toBe(false)
  expect(swipeStarts({ x0: 200, dx: -20, dy: 0 }, 'right')).toBe(false)
})

test('from the very edge the touch is the system’s «back»', () => {
  expect(swipeStarts({ x0: EDGE - 1, dx: 40, dy: 0 }, 'right')).toBe(false)
})

test('let go far enough it opens; to the left it closes', () => {
  expect(swipeDone({ x0: 200, dx: SWIPE_MIN, dy: 10 }, 'right')).toBe(true)
  expect(swipeDone({ x0: 200, dx: SWIPE_MIN - 1, dy: 0 }, 'right')).toBe(false)
  expect(swipeStarts({ x0: 300, dx: -30, dy: 2 }, 'left')).toBe(true)
  expect(swipeDone({ x0: 300, dx: -SWIPE_MIN, dy: 0 }, 'left')).toBe(true)
  expect(swipeDone({ x0: 300, dx: SWIPE_MIN, dy: 0 }, 'left')).toBe(false)
})

test('where the touch began is read from where it is now (the responder’s x0 is 0 before its grant)', () => {
  expect(moveOf({ moveX: 350, dx: 150, dy: 1 })).toEqual({ x0: 200, dx: 150, dy: 1 })
  expect(swipeStarts(moveOf({ moveX: 350, dx: 150, dy: 1 }), 'right')).toBe(true)
  expect(swipeStarts(moveOf({ moveX: 40, dx: 30, dy: 0 }), 'right')).toBe(false)
})
