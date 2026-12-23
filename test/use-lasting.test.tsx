// @vitest-environment jsdom
// #1242: a state is said only when it lasts, and then long enough to be read.
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { useLasting } from '../src/shared/use-lasting.ts'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

const mount = (after?: number) =>
  renderHook(({ on }) => useLasting(on, after), { initialProps: { on: true } })
const pass = (ms: number) => act(() => void vi.advanceTimersByTime(ms))

test('an answer that comes at once is not preceded by a blink', () => {
  const { result, rerender } = mount()
  pass(400)
  rerender({ on: false })
  pass(2000)
  expect(result.current).toBe(false)
})

test('a wait that lasts is said, and stands for a moment after its end', () => {
  const { result, rerender } = mount()
  pass(500)
  expect(result.current).toBe(true)
  rerender({ on: false })
  pass(500)
  expect(result.current).toBe(true)
  pass(100)
  expect(result.current).toBe(false)
})

test('the person’s own ask is said at once', () => {
  const { result } = mount(0)
  pass(0)
  expect(result.current).toBe(true)
})
