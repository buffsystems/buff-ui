// @vitest-environment jsdom
// The chat's last answer or part of the work says when it was (#1223) — on the web and in the
// window (`TranscriptRows`), and on the phone (`SessionScreen`).
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import {
  ICON_NAMES,
  NativeProvider,
  SessionScreen,
  type IconSet,
  type TimelineItem,
} from '../src/native/index.ts'
import { ChatHostProvider, TranscriptRows } from '../src/react/index.ts'
import { chatWords, foldChat, type MessageRec } from '../src/shared/chat/index.ts'

const NOW = new Date(2026, 11, 22, 11, 5).getTime()
const MIN = 60_000
beforeEach(() => {
  vi.useFakeTimers({ now: NOW })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const user = (id: string, at: number): MessageRec => ({
  type: 'user',
  id,
  text: 'Проверь',
  time: { created: at },
})
const answer = (id: string, at: number): MessageRec => ({
  type: 'assistant',
  id,
  content: [{ type: 'text', text: `Ответ ${id}` }],
  time: { created: at, completed: at },
})
const command = (id: string, at: number): MessageRec => ({
  type: 'assistant',
  id,
  content: [
    { type: 'text', text: 'Запускаю проверки.' },
    {
      type: 'tool',
      id: 't',
      name: 'shell',
      state: { status: 'running', input: { command: 'make test' } },
      time: { created: at, ran: at },
    },
  ],
  time: { created: at },
})
const web = (messages: MessageRec[], running = false) => (
  <ChatHostProvider host={{ t: chatWords('ru'), locale: 'ru' }}>
    <TranscriptRows
      rows={foldChat(messages, { running, waiting: false })}
      density="normal"
      now={NOW}
      busy={running}
      actions={{}}
      links={null}
      summaryOf={null}
    />
  </ChatHostProvider>
)

test('web: only the last answer says how long ago it was, and counts on by itself', () => {
  render(
    web([
      user('u1', NOW - 90 * MIN),
      answer('a1', NOW - 80 * MIN),
      user('u2', NOW - 30 * MIN),
      answer('a2', NOW - 28 * MIN),
    ]),
  )
  expect(screen.getAllByText(/назад/)).toHaveLength(1)
  expect(screen.getByText('28 минут назад · 10:37')).toBeTruthy()
  act(() => vi.advanceTimersByTime(2 * MIN))
  expect(screen.getByText('30 минут назад · 10:37')).toBeTruthy()
})

test('web: work under way without an answer says it under its line', () => {
  render(web([user('u1', NOW - 40 * MIN), command('a1', NOW - 28 * MIN)], true))
  expect(screen.getByText('28 минут назад · 10:37')).toBeTruthy()
})

test('web: a request not answered yet says nothing about the agent', () => {
  render(web([user('u1', NOW - 5 * MIN)], true))
  expect(screen.queryByText(/назад/)).toBeNull()
})

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const install = {
  id: 'm',
  kind: 'machine' as const,
  name: 'laptop',
  status: { kind: 'online' as const },
  attention: 0,
}
const WORDS = '28 минут назад · 10:37'
const phone = (items: TimelineItem[]) => (
  <NativeProvider icons={icons} locale="ru">
    <SessionScreen
      install={install}
      status={install.status}
      session={{ id: 's', projectId: 'p', title: 'S', origin: 'phone', when: '', group: 'today' }}
      project={{ id: 'p', name: 'shop', path: '/w', sessions: 1 }}
      items={items}
      lastMoment={WORDS}
    />
  </NativeProvider>
)
const asked: TimelineItem = { kind: 'user', id: 'u', text: 'Проверь', when: 'час назад' }
const work: TimelineItem = {
  kind: 'activity',
  id: 'w',
  state: 'running',
  line: 'Работает',
  rows: [],
}

test('phone: an answer says it beside its model, once', () => {
  render(
    phone(
      [
        asked,
        { kind: 'assistant', id: 'a', markdown: 'Первый' },
        asked,
        { kind: 'assistant', id: 'b', markdown: 'Второй', model: 'Сильная' },
      ].map((item, i) => ({ ...item, id: `${item.id}${i}` }) as TimelineItem),
    ),
  )
  expect(screen.getAllByText(/28 минут назад/)).toHaveLength(1)
  expect(screen.getByText(`Сильная · ${WORDS}`)).toBeTruthy()
  expect(screen.queryByTestId('last-moment')).toBeNull()
})

test('phone: a part of the work, and words said on the way, have it under them', () => {
  const { rerender } = render(phone([asked, work]))
  expect(screen.getByTestId('last-moment').textContent).toBe(WORDS)
  rerender(phone([asked, { kind: 'assistant', id: 's', markdown: 'Смотрю', said: true }]))
  expect(screen.getByTestId('last-moment').textContent).toBe(WORDS)
})

test('phone: under the person’s own words and an answer being written it is not said', () => {
  const { rerender } = render(phone([work, asked]))
  expect(screen.queryByText(WORDS)).toBeNull()
  rerender(phone([asked, { kind: 'assistant', id: 'a', markdown: 'Пи', streaming: true }]))
  expect(screen.queryByText(WORDS)).toBeNull()
})
