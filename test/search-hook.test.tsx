// @vitest-environment jsdom
// The chat search as a client runs it (#1032): the pause, stale answers, pages, «Показать ещё».
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { useChatSearch, type SearchHit, type SearchPage } from '../src/shared/search/index.ts'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

const hit = (chat: string): SearchHit => ({
  chat,
  message: `m-${chat}`,
  title: chat,
  role: 'assistant',
  time: 1,
  before: '',
  match: 'ab',
  after: '',
  more: 0,
})
const chats = Array.from({ length: 20 }, (_, i) => ({ id: `c${i}`, title: `ab ${i}`, updated: i }))

function mount(ask?: (query: string, after?: string) => Promise<SearchPage>, open = true) {
  return renderHook(
    (props: { open: boolean }) =>
      useChatSearch({ open: props.open, chats, projects: [], ...(ask ? { ask } : {}) }),
    { initialProps: { open } },
  )
}
const settle = () => act(() => vi.advanceTimersByTimeAsync(300))
const messages = (hook: ReturnType<typeof mount>) =>
  hook.result.current.groups.find((g) => g.id === 'messages')?.rows.map((r) => r.id) ?? []

test('the place is asked once typing pauses, from two characters', async () => {
  const ask = vi.fn(async () => ({ hits: [hit('x')], next: null }))
  const hook = mount(ask)
  act(() => hook.result.current.setQuery('a'))
  await settle()
  expect(ask).not.toHaveBeenCalled()
  expect(hook.result.current.text).toBe('off')
  act(() => hook.result.current.setQuery('ab'))
  expect(hook.result.current.text).toBe('searching')
  act(() => hook.result.current.setQuery('abc'))
  await settle()
  expect(ask.mock.calls).toEqual([['abc']])
  expect(hook.result.current.text).toBe('done')
  expect(messages(hook)).toEqual(['m-x'])
})

test('an answer to an older query is dropped', async () => {
  const waits: Record<string, (page: SearchPage) => void> = {}
  const ask = (query: string) => new Promise<SearchPage>((done) => (waits[query] = done))
  const hook = mount(ask)
  act(() => hook.result.current.setQuery('ab'))
  await settle()
  act(() => hook.result.current.setQuery('abc'))
  await settle()
  await act(async () => waits.ab!({ hits: [hit('old')] }))
  expect(hook.result.current.text).toBe('searching')
  await act(async () => waits.abc!({ hits: [hit('new')] }))
  expect(messages(hook)).toEqual(['m-new'])
})

test('a place that fails is «failed», not «nothing found»; one that cannot search is «off»', async () => {
  const hook = mount(() => Promise.reject(new Error('offline')))
  act(() => hook.result.current.setQuery('ab'))
  await settle()
  expect(hook.result.current.text).toBe('failed')
  const none = mount()
  act(() => none.result.current.setQuery('ab'))
  await settle()
  expect(none.result.current.text).toBe('off')
})

test('«Показать ещё»: the next page of messages, eight more chats', async () => {
  const ask = vi.fn(async (_query: string, after?: string) =>
    after ? { hits: [hit('y')], next: null } : { hits: [hit('x')], next: 'cursor' },
  )
  const hook = mount(ask)
  act(() => hook.result.current.setQuery('ab'))
  await settle()
  const group = (id: string) => hook.result.current.groups.find((g) => g.id === id)!
  expect([group('chats').rows.length, group('chats').more]).toEqual([8, true])
  expect(group('messages').more).toBe(true)
  act(() => hook.result.current.more('chats'))
  expect(group('chats').rows).toHaveLength(16)
  await act(async () => hook.result.current.more('messages'))
  expect(ask.mock.calls[1]).toEqual(['ab', 'cursor'])
  expect(messages(hook)).toEqual(['m-x', 'm-y'])
  expect(group('messages').more).toBe(false)
})

test('closing forgets the query and what was found', async () => {
  const hook = mount(async () => ({ hits: [hit('x')] }))
  act(() => hook.result.current.setQuery('ab'))
  await settle()
  hook.rerender({ open: false })
  expect(hook.result.current.query).toBe('')
  expect(hook.result.current.groups.map((g) => g.id)).toEqual(['recent'])
})
