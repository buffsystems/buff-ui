// @vitest-environment jsdom
// A list row's own buttons sit beside its press, never inside it (#690), and the waiting mark is
// the brand's brain, named for a screen reader.
import { afterEach, expect, test, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { AccessibilityInfo } from 'react-native'
import {
  Choice,
  ICON_NAMES,
  IconButton,
  NativeProvider,
  Prose,
  Row,
  SessionRow,
  Spinner,
  ThreadComposer,
  type IconSet,
  type NativeHost,
} from '../src/native/index.ts'
import type { BreathProps } from '../src/native/Breath.tsx'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const wrap = (children: ReactNode, host?: NativeHost) => (
  <NativeProvider icons={icons} locale="ru" {...(host && { host })}>
    {children}
  </NativeProvider>
)

test('a pressable row with actions: no button inside a button, each press its own', () => {
  const open = vi.fn()
  const more = vi.fn()
  render(
    wrap(
      <Row
        title="Ветка"
        chevron
        onPress={open}
        actions={<IconButton icon="ellipsis" label="Действия" size="sm" onPress={more} />}
      />,
    ),
  )
  const row = screen.getByRole('button', { name: 'Ветка' })
  const action = screen.getByRole('button', { name: 'Действия' })
  expect(row.contains(action)).toBe(false)
  fireEvent.click(action)
  expect(more).toHaveBeenCalledOnce()
  expect(open).not.toHaveBeenCalled()
  fireEvent.click(row)
  expect(open).toHaveBeenCalledOnce()
  // One way on (#692): the row's own buttons replace the chevron.
  expect(row.querySelector('[data-icon="chevronRight"]')).toBeNull()
})

test('a Buff Code session row keeps its «more» button beside the row, not inside (#692)', () => {
  render(
    wrap(
      <SessionRow
        session={{
          id: 's',
          projectId: 'p',
          title: 'Сессия',
          origin: 'phone',
          when: '10:00',
          group: 'today',
        }}
        onPress={() => {}}
        onMore={() => {}}
      />,
    ),
  )
  const row = screen.getByRole('button', { name: 'Сессия' })
  expect(row.contains(screen.getByRole('button', { name: 'Ещё' }))).toBe(false)
})

test('the waiting mark: the brain, announced as loading', () => {
  const { container } = render(wrap(<Spinner />))
  expect(screen.getByRole('progressbar', { name: 'Загрузка…' })).toBeTruthy()
  expect(container.querySelector('[data-icon="brain"]')).toBeTruthy()
})

/** The system answers «reduce motion»: yes or no. */
const reduceMotion = (reduce: boolean) =>
  vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(reduce)

test('the waiting mark breathes by the host, or by CSS where there is none (#1303)', async () => {
  reduceMotion(false)
  const seen: BreathProps[] = []
  const breath = (props: BreathProps) => {
    seen.push(props)
    return <div data-testid="breath">{props.children}</div>
  }
  render(wrap(<Spinner />, { breath }))
  await waitFor(() => expect(seen.at(-1)).toMatchObject({ active: true, low: 0.4, ms: 2000 }))
  expect(screen.getByTestId('breath').querySelector('[data-icon="brain"]')).toBeTruthy()
  cleanup()

  render(wrap(<Spinner />))
  const drawn = () => getComputedStyle(screen.getByRole('progressbar').firstElementChild!)
  await waitFor(() => expect(drawn().animationDuration).toBe('1000ms'))
  // Keyframes of its own, not only a duration: without them it stood still.
  expect(drawn().animationName).toMatch(/^r-animation/)
})

test('the waiting mark is still for a person who asked for less motion', async () => {
  const asked = reduceMotion(true)
  render(wrap(<Spinner />))
  await act(async () => void (await asked.mock.results[0]!.value))
  const drawn = getComputedStyle(screen.getByRole('progressbar').firstElementChild!)
  expect(drawn.animationDuration).toBe('')
})

test('a choice is a radio when one is picked, a check when several (#692)', () => {
  render(
    wrap(
      <>
        <Choice label="На сервере" picked onPress={() => {}} />
        <Choice label="Постановка" picked={false} multiple onPress={() => {}} />
      </>,
    ),
  )
  expect(screen.getByRole('radio', { name: 'На сервере' })).toBeTruthy()
  expect(screen.getByRole('checkbox', { name: 'Постановка' })).toBeTruthy()
})

test('while Buff answers the send button rests, no brain inside it (#692)', () => {
  render(wrap(<ThreadComposer placeholder="Вопрос" value="ещё" busy onSend={() => {}} />))
  const send = screen.getByRole('button', { name: 'Отправить' })
  expect(send.querySelector('[role="progressbar"]')).toBeNull()
  expect(send.getAttribute('aria-disabled')).toBe('true')
})

test('a statement does not repeat the screen title as its first heading (#692)', () => {
  const { container } = render(
    wrap(
      <Prose
        markdown={'# Экспорт отчётов в PDF\n\nТекст.\n\n## Детали'}
        title="Экспорт  отчётов в pdf"
      />,
    ),
  )
  // The heading after the text stands an empty line below it, in the same selectable text (#947).
  expect(container.textContent?.replace(/\s+/g, ' ')).toBe('Текст. Детали')
})

test('a pressable row tells a screen reader its second line too, not the title alone (#965)', () => {
  render(
    wrap(
      <>
        <Row
          title="Buff Cloud"
          subtitle="Облачная машина · На связи"
          footnote="Трафик за сутки: 1 КБ"
          onPress={() => undefined}
        />
        <Row title="README.md" onPress={() => undefined} />
      </>,
    ),
  )
  // The press is one element to a screen reader: what is drawn inside it is not read by itself.
  const row = screen.getByRole('button', { name: 'Buff Cloud' })
  expect(row.getAttribute('aria-valuetext')).toBe(
    'Облачная машина · На связи, Трафик за сутки: 1 КБ',
  )
  expect(screen.getByRole('button', { name: 'README.md' }).hasAttribute('aria-valuetext')).toBe(
    false,
  )
})
