// @vitest-environment jsdom
// #1303: a long chat opens at its end with the rows of its end alone; the ones above are built as
// the reader comes near them, and what was built once stays.
import { act, cleanup, render, renderHook, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { MORE_ROWS, tailStart, TAIL_ROWS, useChatTail } from '../src/native/chat-tail.ts'
import {
  ICON_NAMES,
  NativeProvider,
  SessionScreen,
  type IconSet,
  type TimelineItem,
} from '../src/native/index.ts'

const row = (n: number) => ({ id: `r${n}` })
const rows = (from: number, to: number) =>
  Array.from({ length: to - from }, (_, i) => row(from + i))
const ids = (list: readonly { id: string }[]) => [list[0]!.id, list.at(-1)!.id, list.length]

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const tail = (items: readonly { id: string }[], over = {}) =>
  renderHook(({ list, opts }) => useChatTail(list, opts), {
    initialProps: { list: items, opts: { all: false, keep: -1, ...over } },
  })
const opts = { all: false, keep: -1 }

test('a short chat is built whole', () => {
  const { result } = tail(rows(0, TAIL_ROWS))
  expect(result.current.hidden).toBe(0)
  expect(result.current.more).toBeUndefined()
})

test('a long chat is built from its end', () => {
  const { result } = tail(rows(0, 200))
  expect(ids(result.current.rows)).toEqual(['r170', 'r199', TAIL_ROWS])
})

test('what the agent adds takes nothing built away', () => {
  const { result, rerender } = tail(rows(0, 200))
  rerender({ list: rows(0, 260), opts })
  expect(ids(result.current.rows)).toEqual(['r170', 'r259', 90])
})

test('near the top more rows are built, once until they are laid out', () => {
  const { result } = tail(rows(0, 200))
  const first = result.current.more!
  act(() => (first(), first()))
  expect(ids(result.current.rows)).toEqual(['r130', 'r199', TAIL_ROWS + MORE_ROWS])
  expect(result.current.more).toBeUndefined()
  act(() => {
    result.current.onLaidOut()
    vi.advanceTimersByTime(200)
  })
  act(() => result.current.more!())
  expect(result.current.rows[0]).toEqual(row(90))
})

test('the first page after the kept end fills the tail; an earlier page waits above', () => {
  const { result, rerender } = tail(rows(195, 200))
  expect(result.current.hidden).toBe(0)
  rerender({ list: rows(100, 200), opts })
  expect(ids(result.current.rows)).toEqual(['r170', 'r199', TAIL_ROWS])
  rerender({ list: rows(50, 200), opts })
  expect(result.current.rows[0]).toEqual(row(170))
})

test('a row that becomes another one does not take the rows around it away', () => {
  const { result, rerender } = tail(rows(0, 200))
  act(() => result.current.more!())
  rerender({ list: [...rows(0, 130), { id: 'joined' }, ...rows(131, 200)], opts })
  expect(result.current.rows[0]).toEqual(row(131))
})

test('a found message is built, wherever it is', () => {
  expect(tailStart(rows(0, 200), new Set(), 40)).toBeLessThan(40)
  expect(tailStart(rows(0, 200), new Set(), 2)).toBe(0)
})

const icons = Object.fromEntries(ICON_NAMES.map((n) => [n, () => <span />])) as unknown as IconSet
const install = {
  id: 'm',
  kind: 'machine' as const,
  name: 'laptop',
  status: { kind: 'online' as const },
  attention: 0,
}
const messages: TimelineItem[] = Array.from({ length: 100 }, (_, i) => ({
  kind: 'user' as const,
  id: `u${i}`,
  text: `Вопрос №${i}.`,
  when: '',
}))
const chat = (over = {}) => (
  <NativeProvider icons={icons} locale="ru">
    <SessionScreen
      install={install}
      status={install.status}
      session={{ id: 's', projectId: 'p', title: 'S', origin: 'phone', when: '', group: 'today' }}
      project={{ id: 'p', name: 'shop', path: '/w', sessions: 1 }}
      items={messages}
      {...over}
    />
  </NativeProvider>
)

test('the screen builds the end, and offers the rest above without asking the machine', () => {
  const onEarlier = vi.fn()
  render(chat({ onEarlier }))
  expect(screen.queryByText('Вопрос №99.')).not.toBeNull()
  expect(screen.queryByText('Вопрос №69.')).toBeNull()
  act(() => screen.getByText('Раньше').click())
  expect(screen.queryByText('Вопрос №30.')).not.toBeNull()
  expect(onEarlier).not.toHaveBeenCalled()
})

test('a chat opened at a found message has it built', () => {
  render(chat({ focusItem: 'u20' }))
  expect(screen.queryByText('Вопрос №20.')).not.toBeNull()
  expect(screen.queryByText('Вопрос №99.')).not.toBeNull()
})
