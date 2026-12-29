// @vitest-environment jsdom
import { act, render } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { InSight, useNow } from '../src/shared/use-now.ts'

afterEach(() => void vi.useRealTimers())

test('the time stands while its screen is covered and is right at once on return', () => {
  vi.useFakeTimers({ now: 0 })
  let drawn = 0
  const Now = () => {
    drawn += 1
    return <p>{useNow() / 1000}</p>
  }
  const screen = (front: boolean) => (
    <InSight.Provider value={front}>
      <Now />
    </InSight.Provider>
  )
  const { container, rerender } = render(screen(true))
  act(() => void vi.advanceTimersByTime(3000))
  expect(container.textContent).toBe('3')
  rerender(screen(false))
  const before = drawn
  act(() => void vi.advanceTimersByTime(60_000))
  expect(drawn).toBe(before)
  rerender(screen(true))
  expect(container.textContent).toBe('63')
})
