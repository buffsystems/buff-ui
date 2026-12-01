// @vitest-environment jsdom
// The chat's turn as every client draws it (#972): one component for the web client and the
// desktop window — the request, the turn's line that opens its steps in words, the answer, and
// what a stopped or failed turn offers. The app gives its words and its few abilities.
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { ChatHostProvider, TranscriptRows, TurnView, type ChatHost } from '../src/react/index.ts'
import { chatWords, foldChat, type MessageRec, type Turn } from '../src/shared/chat/index.ts'

afterEach(cleanup)

const host = (more: Partial<ChatHost> = {}): ChatHost => ({
  t: chatWords('ru'),
  locale: 'ru',
  ...more,
})
const wrap = (children: ReactNode, more?: Partial<ChatHost>) => (
  <ChatHostProvider host={host(more)}>{children}</ChatHostProvider>
)
const tool = (id: string, name: string) => ({
  type: 'tool' as const,
  id,
  name,
  state: { status: 'completed' as const, input: { path: 'notes.txt' } },
  time: { created: 0, ran: 1000, completed: 3000 },
})
const chat = (end: 'succeeded' | 'interrupted'): MessageRec[] => [
  { type: 'user', id: 'u1', text: 'Прочитай заметки', time: { created: 0 } },
  {
    type: 'assistant',
    id: 'a1',
    content: [tool('t1', 'read'), { type: 'text', text: 'В заметках три пункта.' }],
    model: { id: 'gw/strong' },
    time: { created: 1, completed: 21_000 },
  },
  { type: 'idle', id: 'i1', outcome: end, time: { created: 21_000 } },
]
const turnOf = (messages: MessageRec[]): Turn => {
  const row = foldChat(messages, { running: false, waiting: false }).find((r) => r.kind === 'turn')
  if (row?.kind !== 'turn') throw new Error('no turn')
  return row.turn
}
const view = (turn: Turn, more: Partial<Parameters<typeof TurnView>[0]> = {}) => (
  <TurnView
    turn={turn}
    last
    now={21_000}
    density="normal"
    busy={false}
    previousModel={undefined}
    actions={{}}
    links={null}
    {...more}
  />
)

test('a finished turn: the request, one line of what was done, the answer', () => {
  render(wrap(view(turnOf(chat('succeeded')))))
  expect(screen.getByText('Прочитай заметки')).toBeTruthy()
  expect(screen.getByText('В заметках три пункта.')).toBeTruthy()
  // The line is a sentence with a duration — not «Used 1 Read».
  const line = screen.getByRole('button', { name: /Работал.*1 шаг/ })
  expect(line.getAttribute('aria-expanded')).toBe('false')
  fireEvent.click(line)
  // Opened, the step is said in words with what it was done on.
  expect(screen.getByText(/Прочитал/)).toBeTruthy()
  expect(screen.getByText(/notes\.txt/)).toBeTruthy()
})

test('the app names the model beside the answer, and only when it changed', () => {
  const modelName = (model: string | undefined) => (model === 'gw/strong' ? 'Сильная' : undefined)
  const turn = turnOf(chat('succeeded'))
  const { unmount } = render(wrap(view(turn), { modelName }))
  expect(screen.getByText(/Сильная ·/)).toBeTruthy()
  unmount()
  render(wrap(view(turn, { previousModel: turn.tier }), { modelName }))
  expect(screen.queryByText(/Сильная ·/)).toBeNull()
})

test('a stopped turn offers to ask again and to change the request', () => {
  const retry = vi.fn()
  const edit = vi.fn()
  const turn = turnOf(chat('interrupted'))
  render(wrap(view(turn, { actions: { retry, edit } })))
  fireEvent.click(screen.getByRole('button', { name: 'Повторить' }))
  expect(retry).toHaveBeenCalledWith(turn)
  // The request's own actions offer it too; the turn's end is the last of them.
  fireEvent.click(screen.getAllByRole('button', { name: 'Изменить запрос' }).at(-1)!)
  expect(edit).toHaveBeenCalledWith(turn)
})

test('while the chat works nothing can be asked again', () => {
  const retry = vi.fn()
  render(wrap(view(turnOf(chat('interrupted')), { actions: { retry }, busy: true })))
  const button = screen.getByRole('button', { name: 'Повторить' }) as HTMLButtonElement
  expect(button.disabled).toBe(true)
})

// One composition of a chat's rows for the web client and the desktop window.
test('a chat’s rows: turns, a compaction’s note between them, the newest turn marked', () => {
  const messages: MessageRec[] = [
    ...chat('succeeded'),
    { type: 'compaction', id: 'c1', status: 'completed', time: { created: 22_000 } },
    { type: 'user', id: 'u2', text: 'А теперь коротко', time: { created: 23_000 } },
  ]
  const rows = foldChat(messages, { running: true, waiting: false })
  render(
    wrap(
      <TranscriptRows
        rows={rows}
        density="normal"
        now={24_000}
        busy
        actions={{}}
        links={null}
        summaryOf={null}
      />,
    ),
  )
  expect(screen.getByText('Прочитай заметки')).toBeTruthy()
  expect(screen.getByText('А теперь коротко')).toBeTruthy()
  expect(screen.getByText(/Начало чата сжато/)).toBeTruthy()
  // The running turn is the last one, and only it keeps the window's room under itself.
  const turns = document.querySelectorAll('.ui-turn')
  expect(turns.length).toBe(2)
  expect(turns[1]!.classList.contains('ui-turn--last')).toBe(true)
  expect(turns[0]!.classList.contains('ui-turn--last')).toBe(false)
})

test('the app may show its own card for a failed turn', () => {
  const failed: MessageRec[] = [
    { type: 'user', id: 'u1', text: 'Сделай', time: { created: 0 } },
    {
      type: 'assistant',
      id: 'a1',
      content: [],
      error: { type: 'provider.auth', message: 'no key' },
      time: { created: 1, completed: 2 },
    },
    { type: 'idle', id: 'i1', outcome: 'failed', time: { created: 2 } },
  ]
  const turn = turnOf(failed)
  const { unmount } = render(wrap(view(turn)))
  expect(screen.getByText(/Ответ не получен/)).toBeTruthy()
  unmount()
  render(wrap(view(turn, { actions: { failure: () => <p>Войдите в Buff</p> } })))
  expect(screen.getByText('Войдите в Buff')).toBeTruthy()
})

// v0.30.0 acceptance: the machine explains a failure in words and may name an action by its id
// («connect-provider», «replace-key») for an app that has such a button. The id is not for reading.
test('a failed turn shows the machine’s words, never the id of an action', () => {
  const failed: MessageRec[] = [
    { type: 'user', id: 'u1', text: 'Сделай', time: { created: 0 } },
    {
      type: 'assistant',
      id: 'a1',
      content: [],
      error: { type: 'provider.no-route', message: 'Модель сейчас недоступна', status: 200 },
      failure: {
        ru: {
          text: 'Модель сейчас недоступна. Повторите позже.',
          action: 'connect-provider',
          details: 'd',
        },
        en: {
          text: 'The model is unavailable now. Retry later.',
          action: 'connect-provider',
          details: 'd',
        },
      },
      time: { created: 1, completed: 2 },
    },
    { type: 'idle', id: 'i1', outcome: 'failed', time: { created: 2 } },
  ]
  const { container } = render(wrap(view(turnOf(failed))))
  expect(screen.getByText('Модель сейчас недоступна. Повторите позже.')).toBeTruthy()
  expect(container.textContent).not.toContain('connect-provider')
})

test("the app's addition shows under a finished turn's answer only", () => {
  const done: MessageRec[] = [
    { type: 'user', id: 'u1', text: 'Сделай', time: { created: 0 } },
    {
      type: 'assistant',
      id: 'a1',
      content: [{ type: 'text', text: 'Готово' }],
      time: { created: 1, completed: 2 },
    },
    { type: 'idle', id: 'i1', outcome: 'succeeded', time: { created: 2 } },
  ]
  const after = () => <p>Изменено 2 файла</p>
  const { unmount } = render(wrap(view(turnOf(done), { actions: { after } })))
  expect(screen.getByText('Изменено 2 файла')).toBeTruthy()
  unmount()
  const stopped = [...done.slice(0, 2), { ...done[2]!, outcome: 'interrupted' } as MessageRec]
  render(wrap(view(turnOf(stopped), { actions: { after } })))
  expect(screen.queryByText('Изменено 2 файла')).toBeNull()
})

test('the app decides which turns can be asked again or changed', () => {
  const done: MessageRec[] = [
    { type: 'user', id: 'u1', text: 'Сделай', time: { created: 0 } },
    {
      type: 'assistant',
      id: 'a1',
      content: [{ type: 'text', text: 'Готово' }],
      time: { created: 1, completed: 2 },
    },
    { type: 'idle', id: 'i1', outcome: 'interrupted', time: { created: 2 } },
  ]
  const retry = vi.fn()
  const edit = vi.fn()
  const { unmount } = render(wrap(view(turnOf(done), { actions: { retry, edit } })))
  expect(screen.getByRole('button', { name: 'Повторить' })).toBeTruthy()
  unmount()
  render(
    wrap(
      view(turnOf(done), {
        actions: { retry, edit, canRetry: () => false, canEdit: () => false },
      }),
    ),
  )
  expect(screen.queryByRole('button', { name: 'Повторить' })).toBeNull()
  expect(screen.queryByRole('button', { name: 'Изменить запрос' })).toBeNull()
})

// #1024: the plate of a running turn carries the latest thing a person understands.
test('a running turn’s line is the model’s latest sentence and the clock; the action now is under it', () => {
  const messages: MessageRec[] = [
    { type: 'user', id: 'u1', text: 'Разбери почту', time: { created: 0 } },
    {
      type: 'assistant',
      id: 'a1',
      content: [
        tool('t1', 'read'),
        { type: 'text', text: 'Партия 4 готова. **Читаю** 17–18 ноября.' },
        {
          type: 'tool',
          id: 't2',
          name: 'bash',
          state: { status: 'running', input: { command: 'python3 read.py' } },
        },
      ],
      time: { created: 1 },
    },
  ]
  const row = foldChat(messages, { running: true, waiting: false })[0]!
  if (row.kind !== 'turn') throw new Error('no turn')
  const { container } = render(wrap(view(row.turn, { now: 42_000, busy: true })))
  const line = container.querySelector('.ui-activity--running .ui-activity__line')!
  expect(line.querySelector('.ui-activity__label')!.textContent).toBe(
    'Партия 4 готова. Читаю 17–18 ноября.',
  )
  // The clock stands beside the words and is not cut with them; «Работает» is said, not drawn.
  expect(line.querySelector('.ui-activity__meta')!.textContent).toBe('0:42')
  expect(
    screen.getByRole('button', { name: 'Работает: Партия 4 готова. Читаю 17–18 ноября.' }),
  ).toBeTruthy()
  const live = container.querySelector('.ui-activity__live')!
  expect(live.textContent).toBe('2 шагаВыполняет командуpython3 read.py')
  expect(container.textContent).not.toMatch(/думает/i)
  // Opened, the chain is in sight: the row under the line is not repeated.
  fireEvent.click(line)
  expect(container.querySelector('.ui-activity__live')).toBeNull()
  // The sentence is a row of the chain too, as plain as the line says it.
  expect(container.querySelector('.ui-step__verb')!.textContent).toBe('Прочитал файл')
  expect(screen.getAllByText('Партия 4 готова. Читаю 17–18 ноября.').length).toBe(2)
  // …whole on its lines, not cut as a step's verb is.
  expect(container.querySelector('.ui-step--wrap .ui-step__verb')!.textContent).toBe(
    'Партия 4 готова. Читаю 17–18 ноября.',
  )
})

test('the person’s own pictures are tiles by the message that open large; a document stays a chip (#1033)', () => {
  const messages: MessageRec[] = [
    {
      type: 'user',
      id: 'u1',
      text: 'Что на снимке?',
      files: [
        { mime: 'image/png', name: 'photo.png', data: 'AA==' },
        { mime: 'application/pdf', name: 'notes.pdf', data: 'AA==' },
      ],
      time: { created: 0 },
    },
    {
      type: 'assistant',
      id: 'a1',
      content: [{ type: 'text', text: 'Кот.' }],
      time: { created: 1, completed: 2 },
    },
    { type: 'idle', id: 'i1', outcome: 'succeeded', time: { created: 3 } },
  ]
  render(wrap(view(turnOf(messages))))
  const tiles = screen.getByRole('list', { name: 'Картинки' })
  expect(tiles.querySelectorAll('li')).toHaveLength(1)
  expect(tiles.querySelector('img')?.getAttribute('src')).toBe('data:image/png;base64,AA==')
  expect(screen.getByRole('list', { name: 'Файлы сообщения' }).textContent).toBe('notes.pdf')
  fireEvent.click(screen.getByRole('button', { name: 'Открыть картинку: photo.png' }))
  expect(screen.getByRole('dialog', { name: 'photo.png' }).querySelector('img')).toBeTruthy()
})
