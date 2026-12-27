// @vitest-environment jsdom
// #1074: a new chat on a machine is an empty chat — the greeting and the starters, the project over
// the box and the rest in it, through the one chat composer.
import { afterEach, expect, test } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps, ReactNode } from 'react'
import {
  ICON_NAMES,
  NativeProvider,
  NewSessionScreen,
  type Attachment,
  type IconSet,
  type Install,
} from '../src/native/index.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const wrap = (children: ReactNode, locale: 'ru' | 'en' = 'ru') => (
  <NativeProvider icons={icons} locale={locale}>
    {children}
  </NativeProvider>
)
const mac: Install = {
  id: 'mac',
  kind: 'machine',
  name: 'MacBook',
  status: { kind: 'online' },
  attention: 0,
}
const cloud: Install = { ...mac, id: 'cloud', name: 'Buff', cloud: true }
const online = { kind: 'online' } as const
const models = [
  { id: 'flash', name: 'deepseek-v4.1-flash', hint: 'litellm' },
  { id: 'kimi', name: 'kimi-k3', hint: 'litellm' },
]
const model = { id: 'flash', name: 'deepseek-v4.1-flash' }
type Props = ComponentProps<typeof NewSessionScreen>
const page = (p: Partial<Props> = {}, locale: 'ru' | 'en' = 'ru') =>
  render(wrap(<NewSessionScreen install={mac} status={online} choice={{}} {...p} />, locale))
const send = () => fireEvent.click(screen.getByLabelText('Отправить'))
const sheet = (en = false) =>
  fireEvent.click(screen.getByLabelText(en ? /^Model and thinking/ : /^Модель и размышления/))

test('an empty chat: the greeting and the starters; a starter puts its words into the box', () => {
  const typed: string[] = []
  page({
    offers: [{ id: 'o1', label: 'Меню на неделю', prompt: 'Сначала задай мне вопросы' }],
    onPrompt: (v) => typed.push(v),
  })
  expect(screen.getByText('Чем займёмся?')).toBeTruthy()
  fireEvent.click(screen.getByText('Меню на неделю'))
  expect(typed).toEqual(['Сначала задай мне вопросы'])
})

test('a computer: a send without a project marks the project and starts nothing', () => {
  let started = 0
  page({ choice: { model, project: {} }, prompt: 'Почини сборку', onStart: () => started++ })
  expect(screen.queryByText('Нужен проект: в нём будет работать агент')).toBeNull()
  send()
  expect(started).toBe(0)
  expect(screen.getByText('Нужен проект: в нём будет работать агент')).toBeTruthy()
})

test('a computer with a project and a model starts the chat', () => {
  let started = 0
  page({
    choice: { model, project: { name: 'billing' } },
    prompt: 'Почини сборку',
    onStart: () => started++,
  })
  expect(screen.getByLabelText('Проект: billing')).toBeTruthy()
  send()
  expect(started).toBe(1)
})

test('a cloud machine starts without a project; its permissions and window are its own', () => {
  let started = 0
  const choice = {
    model,
    models,
    mode: 'ask' as const,
    context: { tokens: 0, window: 400_000 },
    onPickContext: () => {},
  }
  page({ install: cloud, choice, prompt: 'Сравни тарифы', onStart: () => started++ })
  send()
  expect(started).toBe(1)
  expect(screen.queryByLabelText(/^Режим разрешений/)).toBeNull()
  sheet()
  expect(screen.queryByText('Окно контекста')).toBeNull()
  cleanup()
  page({ choice: { ...choice, project: { name: 'billing' } } })
  expect(screen.getByLabelText(/^Режим разрешений/)).toBeTruthy()
  sheet()
  expect(screen.getByText('Окно контекста')).toBeTruthy()
})

test('no model yet: a computer starts nothing, a cloud machine takes the message (#1292)', () => {
  let started = 0
  const project = { name: 'billing' }
  page({ choice: { project }, prompt: 'Сравни тарифы', onStart: () => started++ })
  send()
  expect(started).toBe(0)
  expect(screen.getByText('Выберите модель')).toBeTruthy()
  cleanup()
  page({ install: cloud, prompt: 'Сравни тарифы', onStart: () => started++ })
  expect(screen.queryByText('Выберите модель')).toBeNull()
  send()
  expect(started).toBe(1)
})

test('a plan or a setup takes no agent of the person', () => {
  const choice = {
    model,
    models,
    agents: [{ id: 'reviewer', name: 'reviewer' }],
    onPickAgent: () => {},
    project: { name: 'billing' },
  }
  page({ choice: { ...choice, work: 'work' } })
  sheet()
  expect(screen.getByText('Агент')).toBeTruthy()
  cleanup()
  page({ choice: { ...choice, work: 'plan' } })
  sheet()
  expect(screen.queryByText('Агент')).toBeNull()
})

test('a new setup: no project to choose; it starts in the last project, or says to open one', () => {
  let started = 0
  page({
    setup: true,
    choice: { model, models, project: { name: 'billing' } },
    prompt: 'Подключи почту',
    onStart: () => started++,
  })
  expect(screen.getByText('Новая самонастройка')).toBeTruthy()
  expect(screen.queryByLabelText(/^Проект/)).toBeNull()
  send()
  expect(started).toBe(1)
  cleanup()
  page({ setup: true, choice: { model } })
  expect(screen.getByText(/откройте в Buff Code хотя бы один проект/)).toBeTruthy()
})

test('the work mode is an icon with its menu; Setup turns the page into a new setup', () => {
  const picked: string[] = []
  page({
    choice: {
      model,
      project: { name: 'billing' },
      work: 'work',
      works: ['work', 'plan', 'setup'],
      onWork: (w) => picked.push(w),
    },
  })
  fireEvent.click(screen.getByLabelText('Режим работы: Работа'))
  fireEvent.click(screen.getByRole('menuitem', { name: /Самонастройка/ }))
  expect(picked).toEqual(['setup'])
})

test('files for the first message are in the box; «+» adds, «✕» takes one away', () => {
  const did: string[] = []
  const file: Attachment = { id: 'f1', name: 'file-1.pdf', size: 2048, kind: 'file' }
  page({
    staged: [file],
    onAttach: () => did.push('attach'),
    onRemoveStaged: (id) => did.push(id),
  })
  expect(screen.getByText('file-1.pdf')).toBeTruthy()
  fireEvent.click(screen.getByLabelText('Добавить'))
  fireEvent.click(screen.getByLabelText('Убрать вложение'))
  expect(did).toEqual(['attach', 'f1'])
})
