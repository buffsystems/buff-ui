// @vitest-environment jsdom
// A turn's work on the phone (#972): one line that opens its steps in words; what a step was
// given and gave under it; and the whole of what the timeline cut (#903, #937).
import { afterEach, expect, test, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ICON_NAMES, NativeProvider, type IconSet } from '../src/native/index.ts'
import type {
  ActivityRow,
  ActivityStep,
  TimelineItem,
} from '../src/native/screens/buffcode/model.ts'
import { TimelinePart } from '../src/native/screens/buffcode/timeline-parts.tsx'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet

const wrap = (node: React.ReactNode) => (
  <NativeProvider icons={icons} locale="ru">
    {node}
  </NativeProvider>
)

const step = (id: string, more: Partial<ActivityStep> = {}): ActivityStep => ({
  kind: 'step',
  id,
  icon: 'read',
  verb: 'Прочитал файл',
  target: `${id}.ts`,
  status: 'done',
  ...more,
})

const turn = (more: Partial<Extract<TimelineItem, { kind: 'activity' }>> = {}): TimelineItem => ({
  kind: 'activity',
  id: 'u:activity',
  state: 'done',
  line: 'Работал 21 с · 2 шага',
  rows: [step('m:a'), step('m:b')],
  ...more,
})

test('a turn is one line; a press opens its steps in words, with the note over them', () => {
  render(wrap(<TimelinePart item={turn({ note: '1 шаг не удался' })} />))
  const line = screen.getByRole('button', { name: 'Работал 21 с · 2 шага' })
  expect(screen.queryByText('m:a.ts')).toBeNull()
  fireEvent.click(line)
  expect(screen.getByText('m:a.ts')).toBeTruthy()
  expect(screen.getByText('m:b.ts')).toBeTruthy()
  expect(screen.getByText('1 шаг не удался')).toBeTruthy()
})

test('a turn without rows is plain text: there is nothing to open', () => {
  render(wrap(<TimelinePart item={turn({ rows: [], line: 'Остановлено вами · 0:04' })} />))
  expect(screen.getByText('Остановлено вами · 0:04')).toBeTruthy()
  expect(screen.queryByRole('button')).toBeNull()
})

test('a step opened shows what it was given and what it gave, each named', () => {
  const details = [
    { label: 'Параметры', text: 'code: 1 + 1' },
    { label: 'Результат', text: '2' },
  ]
  render(wrap(<TimelinePart item={turn({ rows: [step('m:a', { details })] })} />))
  fireEvent.click(screen.getByRole('button', { name: 'Работал 21 с · 2 шага' }))
  expect(screen.queryByText('Параметры')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Прочитал файл m:a.ts' }))
  expect(screen.getByText('Параметры')).toBeTruthy()
  expect(screen.getByText('Результат')).toBeTruthy()
})

test('a failed step says so aloud and paints nothing red', () => {
  const failed = step('m:a', { status: 'error', statusLabel: 'не удалось' })
  render(wrap(<TimelinePart item={turn({ rows: [failed] })} />))
  fireEvent.click(screen.getByRole('button', { name: 'Работал 21 с · 2 шага' }))
  expect(screen.getByLabelText('Прочитал файл m:a.ts не удалось')).toBeTruthy()
})

test('alike steps folded into one row open in place; the reasoning shows its last lines (#1016)', () => {
  const rows: ActivityRow[] = [
    {
      kind: 'thoughts',
      id: 'u:thoughts',
      label: 'Размышления модели',
      markdown: 'Сначала посмотрю.',
    },
    {
      kind: 'group',
      id: 'm:a+',
      icon: 'read',
      label: 'Прочитал 4 файла',
      steps: [step('m:a'), step('m:b')],
    },
  ]
  render(wrap(<TimelinePart item={turn({ rows })} />))
  fireEvent.click(screen.getByRole('button', { name: 'Работал 21 с · 2 шага' }))
  expect(screen.queryByText('m:a.ts')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Прочитал 4 файла' }))
  expect(screen.getByText('m:a.ts')).toBeTruthy()
  // As on claude.ai: a window of its last lines under its title; a press opens it whole.
  expect(screen.getByText('Размышления модели')).toBeTruthy()
  expect(screen.getByText('Сначала посмотрю.')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Развернуть размышления' }))
  fireEvent.click(screen.getByRole('button', { name: 'Свернуть' }))
  expect(screen.getByRole('button', { name: 'Развернуть размышления' })).toBeTruthy()
})

test('a long list shows its start and its end; the middle comes back on a press', () => {
  const rows = ['a', 'b', 'c', 'd', 'e'].map((id) => step(`m:${id}`))
  const fold = { from: 1, to: 4, label: 'Ещё 3 шага' }
  render(wrap(<TimelinePart item={turn({ rows, fold })} />))
  fireEvent.click(screen.getByRole('button', { name: 'Работал 21 с · 2 шага' }))
  expect(screen.getByText('m:a.ts')).toBeTruthy()
  expect(screen.queryByText('m:c.ts')).toBeNull()
  expect(screen.getByText('m:e.ts')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Ещё 3 шага' }))
  expect(screen.getByText('m:c.ts')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Ещё 3 шага' })).toBeNull()
})

test('cut reasoning asks for its whole while its block is open, again for each cut message', () => {
  const onShowAll = vi.fn()
  const thoughts = (cut?: string) =>
    turn({
      rows: [
        {
          kind: 'thoughts',
          id: 'u:thoughts',
          label: 'Размышления модели',
          markdown: 'начало…',
          ...(cut ? { cut } : {}),
        },
      ],
    })
  const { rerender } = render(wrap(<TimelinePart item={thoughts('m1:r0')} onShowAll={onShowAll} />))
  fireEvent.click(screen.getByRole('button', { name: 'Работал 21 с · 2 шага' }))
  expect(onShowAll).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Развернуть размышления' }))
  expect(onShowAll).toHaveBeenCalledTimes(1)
  expect(onShowAll.mock.calls[0]?.[0].id).toBe('m1:r0')
  // The first message came whole; the next one's fragment is still cut — the block stays open.
  rerender(wrap(<TimelinePart item={thoughts('m2:r0')} onShowAll={onShowAll} />))
  expect(screen.getByText('начало…')).toBeTruthy()
  expect(onShowAll).toHaveBeenCalledTimes(2)
  expect(onShowAll.mock.calls[1]?.[0].id).toBe('m2:r0')
  rerender(wrap(<TimelinePart item={thoughts()} onShowAll={onShowAll} />))
  expect(onShowAll).toHaveBeenCalledTimes(2)
})

// #937: an item the timeline holds only the start of is not left cut. Text asks for its whole as
// soon as it shows — no button; a step's details ask when its row is opened. «Show all» comes
// only when the whole has not arrived after a while, to ask again by hand.
test('a cut text asks for its whole at once and offers no button; the whole asks for nothing', () => {
  const onShowAll = vi.fn()
  const cut: TimelineItem = { kind: 'assistant', id: 'a', markdown: 'начало…', clipped: true }
  render(wrap(<TimelinePart item={cut} onShowAll={onShowAll} />))
  expect(onShowAll).toHaveBeenCalledTimes(1)
  expect(onShowAll).toHaveBeenCalledWith(cut)
  expect(screen.queryByRole('button', { name: 'Показать полностью' })).toBeNull()
  cleanup()
  onShowAll.mockClear()
  render(wrap(<TimelinePart item={{ ...cut, clipped: false }} onShowAll={onShowAll} />))
  expect(onShowAll).not.toHaveBeenCalled()
})

test('a card made of a cut call asks for its whole at once: the subagent, the plan, the to-dos (#995)', () => {
  const cards: TimelineItem[] = [
    {
      kind: 'subagent',
      id: 'm:s',
      title: 'Стратегия',
      status: 'done',
      output: 'итог…',
      clipped: true,
    },
    { kind: 'plan', id: 'm:p', markdown: 'план…', clipped: true },
    { kind: 'todo', id: 'm:t', items: [{ content: 'шаг…', status: 'pending' }], clipped: true },
  ]
  for (const card of cards) {
    const onShowAll = vi.fn()
    render(wrap(<TimelinePart item={card} onShowAll={onShowAll} />))
    expect(onShowAll).toHaveBeenCalledWith(card)
    cleanup()
  }
})

test("a cut step asks for its whole when its row is opened, by the row's id, not before", () => {
  const onShowAll = vi.fn()
  const cut = step('m:a', { clipped: true, details: [{ label: 'Результат', text: 'начало…' }] })
  const item = turn({ rows: [cut] })
  render(wrap(<TimelinePart item={item} onShowAll={onShowAll} />))
  fireEvent.click(screen.getByRole('button', { name: 'Работал 21 с · 2 шага' }))
  expect(onShowAll).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Прочитал файл m:a.ts' }))
  expect(onShowAll).toHaveBeenCalledTimes(1)
  expect(onShowAll).toHaveBeenCalledWith({ ...item, id: 'm:a' })
})

test('«Show all» is offered only when the whole has not come after a while', () => {
  vi.useFakeTimers()
  const onShowAll = vi.fn()
  const cut: TimelineItem = { kind: 'assistant', id: 'a', markdown: 'начало…', clipped: true }
  render(wrap(<TimelinePart item={cut} onShowAll={onShowAll} />))
  act(() => void vi.advanceTimersByTime(7000))
  expect(screen.queryByRole('button', { name: 'Показать полностью' })).toBeNull()
  act(() => void vi.advanceTimersByTime(2000))
  fireEvent.click(screen.getByRole('button', { name: 'Показать полностью' }))
  expect(onShowAll).toHaveBeenCalledTimes(2)
  vi.useRealTimers()
})

// #1016: closed, a running turn says how far it got and shows what the model thinks right now.
test('a running turn closed: its progress and the live reasoning under the line', () => {
  render(
    wrap(
      <TimelinePart
        item={turn({
          state: 'running',
          line: 'Работает',
          progress: { steps: '5 шагов', latest: 'Выполняет npm test' },
          live: {
            kind: 'thoughts',
            id: 'r9',
            label: 'Размышляет',
            markdown: 'Тесты упали, смотрю лог',
            streaming: true,
          },
        })}
      />,
    ),
  )
  expect(screen.getByText('5 шагов · Выполняет npm test')).toBeTruthy()
  expect(screen.getByText('Тесты упали, смотрю лог')).toBeTruthy()
  // Opened, the steps say it themselves: the progress goes.
  fireEvent.click(screen.getByRole('button', { name: /^Работает/ }))
  expect(screen.queryByText('5 шагов · Выполняет npm test')).toBeNull()
})

// #1057: a subagent's card is folded; its head folds and opens the result and never leaves the
// chat; «Подробнее» under it opens the subagent's chat.
test("a subagent's card: folded, its head opens it, «Подробнее» opens its chat", () => {
  const onOpenSubagent = vi.fn()
  const card: TimelineItem = {
    kind: 'subagent',
    id: 'm:s',
    title: 'Структура листов',
    agent: 'general',
    status: 'done',
    sessionID: 'ses_c',
    output: 'Все 11 страниц загружены',
  }
  render(wrap(<TimelinePart item={card} onOpenSubagent={onOpenSubagent} />))
  expect(screen.queryByText('Все 11 страниц загружены')).toBeNull()
  const head = screen.getByRole('button', { name: 'general: Структура листов' })
  fireEvent.click(head)
  expect(screen.getByText('Все 11 страниц загружены')).toBeTruthy()
  expect(onOpenSubagent).not.toHaveBeenCalled()
  fireEvent.click(head)
  expect(screen.queryByText('Все 11 страниц загружены')).toBeNull()
  fireEvent.click(screen.getByRole('link', { name: 'Открыть чат помощника' }))
  expect(onOpenSubagent).toHaveBeenCalledWith('ses_c')
})
