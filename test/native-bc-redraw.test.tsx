// @vitest-environment jsdom
// #1303: while the agent works the chat is told of it several times a second — only the row that
// changed is drawn again, and what the person selected or opened in the others stays as it is.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import {
  ICON_NAMES,
  NativeProvider,
  SessionScreen,
  type IconSet,
  type NativeHost,
  type TimelineItem,
} from '../src/native/index.ts'

const drawn: string[] = []
const drawnIcons: string[] = []
const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [
    name,
    () => {
      drawnIcons.push(name)
      return <span data-icon={name} />
    },
  ]),
) as unknown as IconSet
/** The host's native text: every drawing of it is a text laid out again on the phone. */
const host: NativeHost = {
  markdownText: ({ markdown, onSelectionCopy }) => {
    drawn.push(markdown)
    return <p onCopy={onSelectionCopy}>{markdown}</p>
  },
}
const install = {
  id: 'm',
  kind: 'machine' as const,
  name: 'laptop',
  status: { kind: 'online' as const },
  attention: 0,
}
type Props = Partial<ComponentProps<typeof SessionScreen>>
const chat = (answer: string, props: Props = {}, on: NativeHost = host) => (
  <NativeProvider icons={icons} locale="ru" host={on}>
    <SessionScreen
      install={install}
      status={install.status}
      session={{ id: 's', projectId: 'p', title: 'S', origin: 'phone', when: '', group: 'today' }}
      project={{ id: 'p', name: 'shop', path: '/w', sessions: 1 }}
      running
      // New objects every time, as the host makes them on every word of the machine.
      items={items(answer)}
      {...props}
    />
  </NativeProvider>
)
const items = (answer: string): TimelineItem[] => [
  { kind: 'user', id: 'u1', text: 'Первый вопрос', when: '5 мин' },
  {
    kind: 'activity',
    id: 'w1',
    state: 'done',
    line: 'Работал 5 с',
    rows: [
      { kind: 'step', id: 's1', icon: 'read', verb: 'Прочитал', target: 'a.ts', status: 'done' },
    ],
  },
  { kind: 'assistant', id: 'a1', markdown: 'Готовый ответ' },
  { kind: 'user', id: 'u2', text: 'Второй вопрос', when: '1 мин' },
  { kind: 'activity', id: 'w2', state: 'running', line: 'Работает', doing: 'Пишет', rows: [] },
  { kind: 'assistant', id: 'a2', markdown: answer, streaming: true },
]

beforeEach(() => {
  clear.mockClear()
  drawn.length = 0
  drawnIcons.length = 0
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

test('a new piece of the answer draws the answer alone', () => {
  const { rerender } = render(chat('Начало'))
  drawn.length = 0
  rerender(chat('Начало и ещё'))
  expect(drawn).toEqual(['Начало и ещё'])
})

/** What the host hands anew with each word of the machine: every press, list and object. */
const around = (over: Props = {}): Props => ({
  onMenu: () => undefined,
  onBack: () => undefined,
  onView: () => undefined,
  onMore: () => undefined,
  onGit: () => undefined,
  onSend: () => undefined,
  onStop: () => undefined,
  onAttach: () => undefined,
  onPrompt: () => undefined,
  onPickModel: () => undefined,
  onUpdate: () => Promise.resolve(),
  prompt: 'черновик',
  model: 'Sonnet',
  models: [{ id: 'm1', name: 'Sonnet', provider: 'a' }] as unknown as Props['models'] & object,
  attachments: [],
  queued: [{ id: 'q', text: 'в очереди', files: 0 }] as unknown as Props['queued'] & object,
  git: { branch: 'main', ahead: 0, behind: 0, changes: [] } as unknown as Props['git'] & object,
  ...over,
})

test('a new piece of the answer leaves the header, the tabs and the box as they are', () => {
  const { rerender } = render(chat('Начало', around()))
  expect(drawnIcons).toContain('menu')
  drawnIcons.length = 0
  rerender(chat('Начало и ещё', around()))
  expect(drawnIcons).toEqual([])
})

test('a press around the chat goes to the newest handler; what it shows is the newest too', () => {
  const [first, latest] = [vi.fn(), vi.fn()]
  const { rerender } = render(chat('Начало', around({ onStop: first, onBack: first })))
  rerender(chat('Начало и ещё', around({ onStop: latest, onBack: latest, prompt: '' })))
  fireEvent.click(screen.getByRole('button', { name: 'Назад' }))
  fireEvent.click(screen.getByRole('button', { name: 'Остановить' }))
  expect(first).not.toHaveBeenCalled()
  expect(latest).toHaveBeenCalledTimes(2)
  rerender(
    chat(
      'Начало и ещё',
      around({ git: { branch: 'другая', ahead: 0, behind: 0, changes: [] } as never }),
    ),
  )
  expect(screen.getByText('другая')).toBeTruthy()
})

test('nothing new — no text is drawn; the texts and what was opened are the same nodes', () => {
  const { rerender } = render(chat('Начало'))
  fireEvent.click(screen.getByRole('button', { name: 'Работал 5 с' }))
  const [text, step] = [screen.getByText('Готовый ответ'), screen.getByText('a.ts')]
  drawn.length = 0
  rerender(chat('Начало'))
  expect(drawn).toEqual([])
  rerender(chat('Начало и ещё'))
  // The same node: the native text is not set anew, so a selection in it stays.
  expect(screen.getByText('Готовый ответ')).toBe(text)
  expect(screen.getByText('a.ts')).toBe(step)
})

test('the clock of the running turn ticks by itself', () => {
  vi.useFakeTimers()
  vi.setSystemTime(100_000)
  render(chat('Начало', { working: { since: 58_000 } }))
  expect(screen.getByText('0:42')).toBeTruthy()
  drawn.length = 0
  act(() => void vi.advanceTimersByTime(2000))
  expect(screen.getByText('0:44')).toBeTruthy()
  expect(drawn).toEqual([])
})

test('a press in a row that was not drawn again goes to the newest handler', () => {
  const [first, latest] = [vi.fn(), vi.fn()]
  const { rerender } = render(chat('Начало', { onCopyMessage: first }))
  rerender(chat('Начало и ещё', { onCopyMessage: latest }))
  fireEvent.click(screen.getAllByRole('button', { name: 'Скопировать сообщение' })[0]!)
  expect(first).not.toHaveBeenCalled()
  expect(latest).toHaveBeenCalledTimes(1)
})

test('an action that comes later appears in the rows already there, and goes when it is taken', () => {
  const { rerender } = render(chat('Начало'))
  expect(screen.queryAllByRole('button', { name: 'Скопировать сообщение' })).toHaveLength(0)
  rerender(chat('Начало', { onCopyMessage: vi.fn() }))
  expect(screen.queryAllByRole('button', { name: 'Скопировать сообщение' }).length).toBeGreaterThan(
    0,
  )
  rerender(chat('Начало'))
  expect(screen.queryAllByRole('button', { name: 'Скопировать сообщение' })).toHaveLength(0)
})

/** Lets the promise the host answers with be heard. */
const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))
const clear = vi.fn(() => Promise.resolve())
const on = (selected: () => boolean): NativeHost => ({
  ...host,
  selection: { active: () => Promise.resolve(selected()), clear },
})
const finger = (at: Element, kind: 'touchStart' | 'touchEnd') =>
  fireEvent[kind](at, { changedTouches: [{ identifier: 0, pageX: 5, pageY: 5 }], touches: [] })

test('while text is selected the chat stands still; then all that came is shown', async () => {
  vi.useFakeTimers()
  let selected = false
  const select = on(() => selected)
  const { rerender } = render(chat('Начало', {}, select))
  finger(screen.getByText('Начало'), 'touchStart')
  rerender(chat('Начало, ещё', {}, select))
  // Nothing moves under the finger.
  expect(screen.getByText('Начало')).toBeTruthy()
  selected = true
  await pass(600)
  finger(screen.getByText('Начало'), 'touchEnd')
  await pass(5000)
  rerender(chat('Начало, ещё и ещё', {}, select))
  expect(screen.getByText('Начало')).toBeTruthy()
  expect(screen.getByRole('button', { name: /Новое ниже/ })).toBeTruthy()
  selected = false
  await pass(500)
  expect(screen.getByText('Начало, ещё и ещё')).toBeTruthy()
  expect(screen.queryByRole('button', { name: /Новое ниже/ })).toBeNull()
})

test('the reader asks for the new text — it comes though something is still selected', async () => {
  vi.useFakeTimers()
  const select = on(() => true)
  const { rerender } = render(chat('Начало', {}, select))
  finger(screen.getByText('Начало'), 'touchStart')
  await pass(1100)
  finger(screen.getByText('Начало'), 'touchEnd')
  await pass(100)
  rerender(chat('Начало, ещё', {}, select))
  fireEvent.click(screen.getByRole('button', { name: /Новое ниже/ }))
  expect(screen.getByText('Начало, ещё')).toBeTruthy()
  // Left marked, those words would hold the chat at the next press on anything.
  expect(clear).toHaveBeenCalledTimes(1)
})

test('the words are copied — the chat goes on though they are still marked', async () => {
  vi.useFakeTimers()
  const select = on(() => true)
  const { rerender } = render(chat('Начало', {}, select))
  finger(screen.getByText('Начало'), 'touchStart')
  await pass(1100)
  finger(screen.getByText('Начало'), 'touchEnd')
  await pass(100)
  rerender(chat('Начало, ещё', {}, select))
  fireEvent.copy(screen.getByText('Начало'))
  expect(screen.getByText('Начало, ещё')).toBeTruthy()
})

test('a touch that selects nothing holds the chat no longer than itself', async () => {
  vi.useFakeTimers()
  const select = on(() => false)
  const { rerender } = render(chat('Начало', {}, select))
  finger(screen.getByText('Начало'), 'touchStart')
  rerender(chat('Начало, ещё', {}, select))
  // Even when the end of the touch is never told.
  await pass(1500)
  expect(screen.getByText('Начало, ещё')).toBeTruthy()
})

test('of a long answer being written only its end is laid out again; written, it is one text', () => {
  const past = Array.from({ length: 12 }, (_, i) => `Абзац ${i}. ${'слово '.repeat(60)}`.trim())
  const answer = past.join('\n\n')
  const { rerender } = render(chat(`${answer}\n\nХвост`))
  drawn.length = 0
  for (const tail of ['Хвост растёт', 'Хвост растёт дальше']) rerender(chat(`${answer}\n\n${tail}`))
  expect(drawn).toHaveLength(2)
  expect(drawn.every((text) => text.includes('Хвост') && !text.includes('Абзац 0'))).toBe(true)
  drawn.length = 0
  rerender(
    chat('', {
      running: false,
      items: [{ kind: 'assistant', id: 'a2', markdown: `${answer}\n\nХвост`, streaming: false }],
    }),
  )
  const whole = drawn.filter((text) => text.includes('Хвост'))
  expect(whole).toHaveLength(1)
  expect(whole[0]).toContain('Абзац 0')
})
