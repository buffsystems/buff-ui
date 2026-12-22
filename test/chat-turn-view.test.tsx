// @vitest-environment jsdom
// The chat's turn as every client draws it (#972): one component for the web client and the
// desktop window — the request, the turn's line that opens its steps in words, the answer, and
// what a stopped or failed turn offers. The app gives its words and its few abilities.
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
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

// #1064: what the model said on its way is read as text; the work after it has its own line.
test('a running turn is drawn in its order: the work done, the model’s sentence, the step at work', () => {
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
  // The work before the sentence is over: its own line, closed.
  const lines = [...container.querySelectorAll('.ui-activity__line')]
  expect(lines.length).toBe(2)
  // …its line says its time, and beside it what it amounts to (#1064): the same pills everywhere.
  expect(lines[0]!.querySelector('.ui-activity__label')!.textContent).toBe('Работал 3 с')
  expect([...lines[0]!.querySelectorAll('.ui-badge')].map((b) => b.textContent)).toEqual([
    '1 шаг',
    '1 действие',
  ])
  expect(lines[0]!.querySelector('.ui-activity__kinds')!.textContent).toBe('Чтение')
  // The sentence is text between them, with its Markdown — not a row of the steps.
  const said = container.querySelector('.ui-msg--assistant')!
  expect(said.textContent!.trim()).toBe('Партия 4 готова. Читаю 17–18 ноября.')
  expect(said.querySelector('strong')!.textContent).toBe('Читаю')
  expect(lines[0]!.compareDocumentPosition(said) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  expect(said.compareDocumentPosition(lines[1]!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  // The line at work is the step now, with the clock beside it; «Работает» is said, not drawn.
  const line = container.querySelector('.ui-activity--running .ui-activity__line')!
  expect(line).toBe(lines[1])
  // #1065: the line at work carries the breathing brain; the part that is over does not.
  expect(line.querySelector('.ui-working-mark')).toBeTruthy()
  expect(lines[0]!.querySelector('.ui-working-mark')).toBeNull()
  expect(line.querySelector('.ui-activity__label')!.textContent).toBe('Выполняет python3 read.py')
  // The clock is the whole turn's, not this part's (which began 3 s in).
  expect(line.querySelector('.ui-activity__meta')!.textContent).toBe('0:42')
  expect(screen.getByRole('button', { name: /^Работает: Выполняет python3 read.py/ })).toBeTruthy()
  expect(container.textContent).not.toMatch(/думает/i)
  // Opened, the part shows its own steps only.
  fireEvent.click(line)
  expect(container.querySelector('.ui-activity__live')).toBeNull()
  expect(container.querySelectorAll('.ui-step__verb').length).toBe(1)
  // …and so does the step that still runs.
  expect(container.querySelector('.ui-step--running .ui-working-mark')).toBeTruthy()
  expect(container.querySelectorAll('.ui-step--wrap').length).toBe(0)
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

// #1146: a file put among the words keeps its mark there; the mark is a press that opens it, and the
// tile or the chip carries the same number. An @-mention is named in the words already: no chip.
test('marks of the person’s attachments are presses; the files carry their numbers (#1146)', async () => {
  const pasted = btoa(unescape(encodeURIComponent('строка 1\nстрока 2\nстрока 3')))
  const text = 'На [Картинка 1] ошибка, лог [Текст 2: 3 строки], и @a.ts'
  const messages: MessageRec[] = [
    {
      type: 'user',
      id: 'u1',
      text,
      files: [
        {
          mime: 'image/png',
          name: 'shot.png',
          data: 'AA==',
          mention: { start: 3, end: 15, text: '[Картинка 1]' },
        },
        {
          mime: 'text/plain',
          name: 'Вставленный текст',
          data: pasted,
          mention: { start: 28, end: 48, text: '[Текст 2: 3 строки]' },
        },
        {
          mime: 'text/plain',
          name: 'a.ts',
          data: 'AA==',
          mention: { start: 52, end: 57, text: '@a.ts' },
        },
      ],
      time: { created: 0 },
    },
    {
      type: 'assistant',
      id: 'a1',
      content: [{ type: 'text', text: 'Вижу.' }],
      time: { created: 1, completed: 2 },
    },
    { type: 'idle', id: 'i1', outcome: 'succeeded', time: { created: 3 } },
  ]
  const { container } = render(wrap(view(turnOf(messages))))
  const marks = [...container.querySelectorAll<HTMLButtonElement>('button.ui-mark')]
  // The press is named by what it shows (axe label-content-name-mismatch): number, then word.
  expect(marks.map((m) => m.hasAttribute('aria-label'))).toEqual([false, false])
  expect(screen.getByRole('button', { name: '1 Картинка' })).toBe(marks[0])
  expect(screen.getByRole('button', { name: '2 Текст · 3 строки' })).toBe(marks[1])
  expect(container.querySelector('.ui-picture__n')?.textContent).toBe('1')
  const chips = screen.getByRole('list', { name: 'Файлы сообщения' })
  expect(chips.querySelectorAll('li')).toHaveLength(1)
  expect(chips.querySelector('.ui-attachment__n')?.textContent).toBe('2')
  fireEvent.click(marks[0]!)
  expect(screen.getByRole('dialog', { name: 'shot.png' }).querySelector('img')).toBeTruthy()
  fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' })
  fireEvent.click(marks[1]!)
  expect(
    (await screen.findByRole('dialog', { name: 'Вставленный текст' })).querySelector('pre')
      ?.textContent,
  ).toBe('строка 1\nстрока 2\nстрока 3')
})

// #1201: a sent file opens before it is saved — a text file is read whole, any other is named with
// its size and saved from there.
test('a sent file opens: a text file whole, any other by its size with «Скачать» (#1201)', async () => {
  const saveFile = vi.fn()
  const notes = btoa('a = 1\nb = 2')
  const messages: MessageRec[] = [
    {
      type: 'user',
      id: 'u1',
      text: 'Смотри',
      files: [
        { mime: 'application/octet-stream', name: 'conf.toml', data: notes },
        { mime: 'application/pdf', name: 'notes.pdf', data: 'AAAA' },
      ],
      time: { created: 0 },
    },
    {
      type: 'assistant',
      id: 'a1',
      content: [{ type: 'text', text: 'Ок.' }],
      time: { created: 1, completed: 2 },
    },
    { type: 'idle', id: 'i1', outcome: 'succeeded', time: { created: 3 } },
  ]
  render(wrap(view(turnOf(messages)), { saveFile }))
  fireEvent.click(screen.getByRole('button', { name: /conf\.toml/ }))
  expect(
    (await screen.findByRole('dialog', { name: 'conf.toml' })).querySelector('pre')?.textContent,
  ).toBe('a = 1\nb = 2')
  fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' })
  fireEvent.click(screen.getByRole('button', { name: /notes\.pdf/ }))
  const dialog = await screen.findByRole('dialog', { name: 'notes.pdf' })
  expect(saveFile).not.toHaveBeenCalled()
  expect(dialog.textContent).toMatch(/3 Б/)
  fireEvent.click(screen.getByRole('button', { name: 'Скачать' }))
  await waitFor(() => expect(saveFile).toHaveBeenCalledTimes(1))
})

// #1056/#1057: a helper's call is a card between the work before it and the work after it;
// folded at first, its head folds and opens it, «Подробнее» under it leads to its chat.
test("a helper's card: in its place, folded, opened by its head, «Подробнее» to its chat", () => {
  const helper = {
    type: 'tool' as const,
    id: 'h1',
    name: 'subagent',
    state: {
      status: 'completed' as const,
      input: { agent: 'general', description: 'Структура листов' },
      content: [
        {
          type: 'text' as const,
          text: '<subagent sessionID="ses_c">\nВсе 11 страниц\n</subagent>',
        },
      ],
      metadata: { sessionID: 'ses_c', status: 'completed' },
    },
    time: { created: 3_000, ran: 3_000, completed: 43_000 },
  }
  const step = (
    id: string,
    part: ReturnType<typeof tool> | typeof helper,
    at: number,
  ): MessageRec => ({
    type: 'assistant',
    id,
    content: [part],
    time: { created: at, completed: at + 1_000 },
  })
  const turn = turnOf([
    { type: 'user', id: 'u1', text: 'Собери форму', time: { created: 0 } },
    step('a1', tool('t1', 'read'), 1_000),
    step('a2', helper, 3_000),
    step('a3', tool('t2', 'read'), 45_000),
    step('a4', tool('t3', 'grep'), 47_000),
    {
      type: 'assistant',
      id: 'a5',
      content: [{ type: 'text', text: 'Готово.' }],
      time: { created: 49_000, completed: 50_000 },
    },
    { type: 'idle', id: 'i1', outcome: 'succeeded', time: { created: 50_000 } },
  ])
  const openHelper = vi.fn()
  const { container } = render(
    wrap(view(turn, { actions: { helperHref: (s) => `#/c/${s}`, openHelper } })),
  )
  // In order: the work before (1 step), the card, the work after (2 steps).
  const order = [...container.querySelectorAll('.ui-activity, .ui-helper')].map((el) =>
    el.classList.contains('ui-helper')
      ? 'helper'
      : [...el.querySelectorAll('.ui-badge')].map((b) => b.textContent).join(' · '),
  )
  expect(order).toEqual(['1 шаг · 1 действие', 'helper', '2 шага · 2 действия'])
  const head = screen.getByRole('button', { name: /general.*Структура листов/ })
  expect(head.getAttribute('aria-expanded')).toBe('false')
  expect(screen.queryByText('Все 11 страниц')).toBeNull()
  fireEvent.click(head)
  expect(head.getAttribute('aria-expanded')).toBe('true')
  expect(screen.getByText('Все 11 страниц')).toBeTruthy()
  // The head only folds: the chat opens by «Подробнее».
  expect(openHelper).not.toHaveBeenCalled()
  fireEvent.click(head)
  expect(screen.queryByText('Все 11 страниц')).toBeNull()
  const more = screen.getByRole('link', { name: 'Подробнее' })
  expect(more.getAttribute('href')).toBe('#/c/ses_c')
  fireEvent.click(more)
  expect(openHelper).toHaveBeenCalledWith('ses_c')
})
