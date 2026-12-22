// @vitest-environment jsdom
// #1074: one composer for every chat — the open chat, a new chat and the start screen hand it the
// chat's choice as data; what is shown where is decided once, here.
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import {
  ChatComposer,
  ICON_NAMES,
  NativeProvider,
  type ChatChoice,
  type IconSet,
} from '../src/native/index.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const wrap = (children: ReactNode) => (
  <NativeProvider icons={icons} locale="ru">
    {children}
  </NativeProvider>
)
const models = [
  { id: 'flash', name: 'deepseek-v4.1-flash', hint: 'litellm' },
  { id: 'kimi', name: 'kimi-k3', hint: 'litellm' },
]
const box = (choice: ChatChoice) => render(wrap(<ChatComposer opened value="" choice={choice} />))

test('the model chip names the model and a picked thinking; the default thinking is not named', () => {
  const chip = (variant?: string) => {
    cleanup()
    box({ model: { name: 'Сбалансированная' }, ...(variant ? { variant } : {}), onModel: () => {} })
    return screen.getByLabelText(/^Модель и размышления/).textContent ?? ''
  }
  expect(chip('high')).toBe('Сбалансированная · Высокие')
  expect(chip('default')).toBe('Сбалансированная')
  expect(chip()).toBe('Сбалансированная')
})

test('the model chip opens the sheet: a model is picked; a row opens its options in its place', () => {
  const did: string[] = []
  box({
    model: { id: 'flash', name: 'deepseek-v4.1-flash' },
    models,
    onPickModel: (id) => did.push(id),
    variants: ['low', 'high'],
    onPickVariant: (id) => did.push(`thinking:${id}`),
    context: { tokens: 0, window: 500_000 },
    onPickContext: (id) => did.push(`context:${id}`),
    agents: [
      { id: 'build', name: 'build' },
      { id: 'reviewer', name: 'reviewer' },
    ],
    agent: 'build',
    onPickAgent: (id) => did.push(`agent:${id}`),
    onDetails: () => did.push('details'),
  })
  const open = () => fireEvent.click(screen.getByLabelText(/^Модель и размышления/))
  open()
  expect(screen.getByText('Максимум модели · 500k')).toBeTruthy()
  fireEvent.click(screen.getByText('kimi-k3'))
  open()
  fireEvent.click(screen.getByText('Режим размышлений'))
  fireEvent.click(screen.getByText('Высокие'))
  open()
  fireEvent.click(screen.getByText('Окно контекста'))
  fireEvent.click(screen.getByText(/^Свой/))
  open()
  fireEvent.click(screen.getByText('Агент'))
  fireEvent.click(screen.getByText('reviewer'))
  open()
  fireEvent.click(screen.getByText('О чате'))
  expect(did).toEqual(['kimi', 'thinking:high', 'context:custom', 'agent:reviewer', 'details'])
})

test('the sheet offers only what the choice has: no context, no agent', () => {
  box({
    model: { id: 'fast', name: 'Сбалансированная' },
    models,
    variants: ['high'],
    onPickVariant: () => {},
  })
  fireEvent.click(screen.getByLabelText(/^Модель и размышления/))
  expect(screen.getByText('Режим размышлений')).toBeTruthy()
  expect(screen.queryByText('Окно контекста')).toBeNull()
  expect(screen.queryByText('Агент')).toBeNull()
})

test('over the box: where the message goes and the project, each opens its picker', () => {
  const did: string[] = []
  box({
    target: { kind: 'computer', name: 'Mac mini', onPress: () => did.push('to') },
    project: { name: 'site', onPress: () => did.push('project') },
  })
  fireEvent.click(screen.getByLabelText('Кому: Mac mini'))
  fireEvent.click(screen.getByLabelText('Проект: site'))
  expect(did).toEqual(['to', 'project'])
})

test('a project the chat needs and a send without it: the chip is marked, a line says why', () => {
  box({ project: { missing: true } })
  expect(screen.getByLabelText('Проект: —')).toBeTruthy()
  expect(screen.getByText('Нужен проект: в нём будет работать агент')).toBeTruthy()
})

test('a chosen project is never marked missing', () => {
  box({ project: { name: 'site', missing: true } })
  expect(screen.queryByText('Нужен проект: в нём будет работать агент')).toBeNull()
})

test('no permissions in the choice — no permissions icon; the work mode is an icon', () => {
  box({ work: 'work', works: ['work', 'plan'], onWork: () => {} })
  expect(screen.getByLabelText('Режим работы: Работа')).toBeTruthy()
  expect(screen.queryByLabelText(/^Режим разрешений/)).toBeNull()
})

// #1088: the link to the machine drops for a moment while the person writes. A box that stops
// being editable loses the focus on iOS — and the keyboard with it; the send is what waits.
test('a box being written in stays writable when the composer turns disabled; an idle one does not', () => {
  const at = (disabled: boolean) => (
    <ChatComposer opened value="Привет" disabled={disabled} onSend={() => {}} choice={{}} />
  )
  const { rerender } = render(wrap(at(false)))
  const input = () => screen.getByLabelText('Напишите агенту…') as HTMLTextAreaElement
  fireEvent.focus(input())
  rerender(wrap(at(true)))
  expect(input().readOnly).toBe(false)
  expect(screen.getByLabelText('Отправить').getAttribute('aria-disabled')).toBe('true')
  fireEvent.blur(input())
  expect(input().readOnly).toBe(true)
})

// #1201: an attachment in the box opens — by its chip, or by a press on its mark in the text; the
// caret put beside a mark, or moved by typing, opens nothing.
test('a chip and a press inside its mark open the attachment; typing past a mark does not', () => {
  vi.useFakeTimers()
  const opened: string[] = []
  const value = 'смотри [Текст 1: 3 строки] тут'
  render(
    wrap(
      <ChatComposer
        opened
        value={value}
        choice={{}}
        attachments={[
          { id: 'a1', name: 'Вставленный текст', size: 30, kind: 'text', mark: 1, lines: 3 },
        ]}
        onChange={() => {}}
        onOpenAttachment={(id) => opened.push(id)}
      />,
    ),
  )
  fireEvent.click(screen.getByRole('button', { name: 'Открыть Вставленный текст' }))
  expect(opened).toEqual(['a1'])
  const box = screen.getByLabelText('Напишите агенту…') as HTMLTextAreaElement
  const caret = (at: number) => {
    box.setSelectionRange(at, at)
    fireEvent.select(box)
  }
  caret(7)
  vi.runAllTimers()
  expect(opened).toEqual(['a1'])
  caret(12)
  vi.runAllTimers()
  expect(opened).toEqual(['a1', 'a1'])
  caret(13)
  fireEvent.change(box, { target: { value: value + '!' } })
  vi.runAllTimers()
  expect(opened).toEqual(['a1', 'a1'])
  vi.useRealTimers()
})

// #1201 (phone live check): a chip pressed while typing left the keyboard up, and the keyboard hid
// the sheet's actions — the chip lets the box go, as a press inside a mark does.
test('a chip pressed while the box is focused lets the box go', () => {
  render(
    wrap(
      <ChatComposer
        opened
        value="смотри [Текст 1: 3 строки]"
        choice={{}}
        attachments={[
          { id: 'a1', name: 'Вставленный текст', size: 30, kind: 'text', mark: 1, lines: 3 },
        ]}
        onChange={() => {}}
        onOpenAttachment={() => {}}
      />,
    ),
  )
  const box = screen.getByLabelText('Напишите агенту…') as HTMLTextAreaElement
  box.focus()
  expect(document.activeElement).toBe(box)
  fireEvent.click(screen.getByRole('button', { name: 'Открыть Вставленный текст' }))
  expect(document.activeElement).not.toBe(box)
})
