// @vitest-environment jsdom
// #1242: a chat pulled up past its end asks for the latest messages again, and says it is doing so.
import { act, cleanup, render, renderHook, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { PULL_AT, useEndPull, type PullArea } from '../src/native/end-pull.ts'
import { useFollowEnd } from '../src/native/follow-end.ts'
import { ICON_NAMES, NativeProvider, SessionScreen, type IconSet } from '../src/native/index.ts'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

/** A list of 1000 in a window of 400: it ends at 600. */
const at = (y: number, height = 1000) =>
  ({
    nativeEvent: {
      contentOffset: { x: 0, y },
      contentSize: { width: 300, height },
      layoutMeasurement: { width: 300, height: 400 },
    },
  }) as never

test('let go far enough past the end asks once; short of it or on the way there asks nothing', () => {
  const ask = vi.fn()
  const { result } = renderHook(() => useEndPull(ask))
  const drag = (y: number, height?: number) =>
    act(() => {
      result.current.onScrollBeginDrag()
      result.current.onScroll(at(y, height))
      result.current.onScrollEndDrag(at(y, height))
    })
  drag(600)
  drag(600 + PULL_AT - 1)
  expect(ask).not.toHaveBeenCalled()
  drag(600 + PULL_AT)
  expect(ask).toHaveBeenCalledTimes(1)
  // A chat shorter than its window ends at its top.
  drag(PULL_AT, 200)
  expect(ask).toHaveBeenCalledTimes(2)
})

test('the bounce of a fling past the end is not a pull', () => {
  const ask = vi.fn()
  const { result } = renderHook(() => useEndPull(ask))
  act(() => {
    result.current.onScrollBeginDrag()
    result.current.onScrollEndDrag(at(300))
    result.current.onScroll(at(600 + PULL_AT))
  })
  expect(result.current.armed).toBe(false)
  expect(ask).not.toHaveBeenCalled()
})

test('Android: the host’s view tells how far the finger went on', () => {
  const ask = vi.fn()
  const { result } = renderHook(() => useEndPull(ask))
  const pull = (distance: number, done: boolean) =>
    act(() => result.current.onAreaPull({ nativeEvent: { distance, done } }))
  pull(PULL_AT * 2, false)
  expect(result.current.armed).toBe(true)
  pull(0, true)
  expect(ask).not.toHaveBeenCalled()
  pull(PULL_AT * 2, true)
  expect(ask).toHaveBeenCalledTimes(1)
})

test('the line under the messages is no new message to a reader further up', () => {
  const { result } = renderHook(() => useFollowEnd())
  const scrollToEnd = vi.fn()
  result.current.ref.current = { scrollToEnd, scrollTo: vi.fn() } as never
  act(() => result.current.onContentSizeChange(300, 1000))
  act(() => result.current.onScroll(at(600)))
  act(() => result.current.onScroll(at(100)))
  act(() => result.current.onContentSizeChange(300, 1040, 40))
  act(() => result.current.onContentSizeChange(300, 1000, 0))
  expect(result.current.fresh).toBe(false)
  // A message that came in place of the line is one.
  act(() => result.current.onContentSizeChange(300, 1040, 40))
  act(() => result.current.onContentSizeChange(300, 1300, 0))
  expect(result.current.fresh).toBe(true)
})

test('a reader at the end sees the line come', () => {
  const { result } = renderHook(() => useFollowEnd())
  const scrollToEnd = vi.fn()
  result.current.ref.current = { scrollToEnd, scrollTo: vi.fn() } as never
  act(() => result.current.onContentSizeChange(300, 1000))
  scrollToEnd.mockClear()
  act(() => result.current.onContentSizeChange(300, 1040, 40))
  expect(scrollToEnd).toHaveBeenCalledTimes(1)
})

const icons = Object.fromEntries(ICON_NAMES.map((n) => [n, () => <i data-icon={n} />])) as never
let tell: ((distance: number, done: boolean) => void) | null = null
const Area: PullArea = ({ active, onPull, children }) => {
  tell = active ? (distance, done) => onPull({ nativeEvent: { distance, done } }) : null
  return <>{children}</>
}
const chat = (p: { updating?: boolean; onUpdate?: () => Promise<unknown> }): ReactNode => (
  <NativeProvider icons={icons as IconSet} locale="ru">
    <SessionScreen
      install={{ id: 'm', kind: 'machine', name: 'pc', status: { kind: 'online' }, attention: 0 }}
      status={{ kind: 'online' }}
      session={{ id: 's', projectId: 'p', title: 'S', origin: 'phone', when: '', group: 'today' }}
      project={{ id: 'p', name: 'shop', path: '/w', sessions: 1 }}
      items={[]}
      pullArea={Area}
      {...p}
    />
  </NativeProvider>
)
const line = () => screen.queryByTestId('chat-updating')
const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))

test('a chat that is being updated says so once it lasts', async () => {
  render(chat({ updating: true }))
  expect(line()).toBeNull()
  await pass(500)
  expect(line()?.textContent).toContain('Обновляем сообщения…')
})

test('a pull says so at once, takes no second one meanwhile and ends with the answer', async () => {
  let answer = () => {}
  const onUpdate = vi.fn(() => new Promise<void>((done) => (answer = done)))
  render(chat({ onUpdate }))
  act(() => tell!(PULL_AT * 2, true))
  await pass(0)
  expect(line()).not.toBeNull()
  expect(tell).toBeNull()
  answer()
  await pass(0)
  await pass(600)
  expect(line()).toBeNull()
  expect(tell).not.toBeNull()
  expect(onUpdate).toHaveBeenCalledTimes(1)
})
