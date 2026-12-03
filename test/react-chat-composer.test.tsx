// @vitest-environment jsdom
// #1074: the browser's face of the one chat composer — the web client and the desktop window
// draw it from the same `composerView` as the phone.
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { afterEach, beforeAll, expect, test } from 'vitest'
import { ChatComposer, LocaleProvider, SendButton } from '../src/react/index.ts'
import type { ChatChoice } from '../src/shared/composer.ts'
import { shimLayoutApis } from './jsdom-shims.ts'

beforeAll(shimLayoutApis)
afterEach(cleanup)

const box = (choice: ChatChoice, p: Partial<ComponentProps<typeof ChatComposer>> = {}) =>
  render(
    <LocaleProvider locale="ru">
      <ChatComposer
        choice={choice}
        value=""
        onChange={() => {}}
        onSubmit={() => {}}
        placeholder="Спросите"
        label="Сообщение"
        send={<SendButton label="Отправить" />}
        {...p}
      />
    </LocaleProvider>,
  )

const desktop: ChatChoice = {
  model: { id: 'flash', name: 'deepseek-v4.1-flash' },
  models: [
    { id: 'flash', name: 'deepseek-v4.1-flash' },
    { id: 'kimi', name: 'kimi-k3' },
  ],
  variant: 'high',
  variants: ['low', 'high'],
  context: { tokens: 0, window: 500_000 },
}

test('the chip names the model with its thinking; the panel picks a model', () => {
  const did: string[] = []
  box({ ...desktop, onPickModel: (id) => did.push(id) })
  fireEvent.click(
    screen.getByRole('button', { name: 'Модель и размышления: deepseek-v4.1-flash · Высокие' }),
  )
  fireEvent.click(screen.getByRole('radio', { name: /kimi-k3/ }))
  expect(did).toEqual(['kimi'])
})

test('a row of the panel opens its options in place; «←» comes back; a pick reports it', () => {
  const did: string[] = []
  box({ ...desktop, onPickVariant: () => {}, onPickContext: (id) => did.push(id) })
  fireEvent.click(screen.getByRole('button', { name: /^Модель и размышления/ }))
  fireEvent.click(screen.getByRole('button', { name: /Окно контекста/ }))
  expect(screen.queryByRole('radio', { name: /kimi-k3/ })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Окно контекста' }))
  expect(screen.getByRole('radio', { name: /kimi-k3/ })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: /Окно контекста/ }))
  fireEvent.click(screen.getByRole('radio', { name: /Компактный/ }))
  expect(did).toEqual(['64000'])
})

test('over the box: the target and the project; a missing project is marked and said', () => {
  const did: string[] = []
  box({
    target: { kind: 'computer', name: 'Mac mini', onPress: () => did.push('to') },
    project: { missing: true, onPress: () => did.push('project') },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Кому: Mac mini' }))
  const project = screen.getByRole('button', { name: 'Проект: —' })
  expect(project.getAttribute('aria-invalid')).toBe('true')
  fireEvent.click(project)
  expect(did).toEqual(['to', 'project'])
  expect(screen.getByText('Нужен проект: в нём будет работать агент')).toBeTruthy()
})

test('the modes are icons with their menus; a pick is reported', () => {
  const did: string[] = []
  box({
    mode: 'ask',
    onMode: (m) => did.push(m),
    work: 'work',
    works: ['work', 'plan'],
    onWork: (w) => did.push(w),
  })
  fireEvent.click(screen.getByRole('button', { name: 'Режим разрешений: Спрашивать' }))
  fireEvent.click(screen.getByRole('menuitemradio', { name: /Полный доступ/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Режим работы: Работа' }))
  fireEvent.click(screen.getByRole('menuitemradio', { name: /План/ }))
  expect(did).toEqual(['full', 'plan'])
})

test('the host’s own editor takes the text area’s place; the box keeps the rest', () => {
  box(desktop, { input: <div role="textbox" aria-label="Редактор окна" /> })
  expect(screen.getByRole('textbox', { name: 'Редактор окна' })).toBeTruthy()
  expect(document.querySelector('textarea')).toBeNull()
  expect(screen.getByRole('button', { name: /^Модель и размышления/ })).toBeTruthy()
})

test('«Управление моделями» at the panel’s end opens the host’s place for them', () => {
  const did: string[] = []
  box({ ...desktop, onManageModels: () => did.push('manage') })
  fireEvent.click(screen.getByRole('button', { name: /^Модель и размышления/ }))
  fireEvent.click(screen.getByRole('button', { name: /Управление моделями/ }))
  expect(did).toEqual(['manage'])
})
