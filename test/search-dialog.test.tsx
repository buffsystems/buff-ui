// @vitest-environment jsdom
// The chat search dialog (#1032): the groups as a listbox the field drives, the found words
// marked, the keyboard, what is said aloud.
import { afterEach, beforeAll, expect, test, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import {
  LocaleProvider,
  SearchButton,
  SearchDialog,
  useChatSearch,
  type SearchPage,
  type SearchRow,
} from '../src/react/index.ts'
import { shimLayoutApis } from './jsdom-shims.ts'

beforeAll(shimLayoutApis)
afterEach(cleanup)

const NOW = new Date(2026, 10, 30, 15).getTime()
const chats = [
  { id: 'c1', title: 'Меню на осень', updated: NOW - 1000, projectId: 'p1', project: 'Кафе' },
  { id: 'c2', title: 'Маршрут', updated: NOW - 2 * 86_400_000 },
]
const projects = [{ id: 'p1', name: 'Кафе' }]
const actions = [{ id: 'newChat', label: 'Новый чат', lead: true }]
const page: SearchPage = {
  hits: [
    {
      chat: 'c2',
      message: 'm7',
      title: 'Маршрут',
      role: 'assistant',
      time: NOW,
      before: 'ужин с ',
      match: 'меню',
      after: ' в городе',
      more: 2,
    },
  ],
  next: null,
}

function Demo({
  ask,
  onPick = () => {},
}: {
  ask?: () => Promise<SearchPage>
  onPick?: (row: SearchRow) => void
}) {
  const [open, setOpen] = useState(true)
  const search = useChatSearch({
    open,
    chats,
    projects,
    actions,
    ...(ask ? { ask } : {}),
    pause: 0,
  })
  return (
    <LocaleProvider locale="ru">
      <SearchButton keys={['Ctrl', 'K']} onClick={() => setOpen(true)} />
      <SearchDialog open={open} onOpenChange={setOpen} search={search} onPick={onPick} now={NOW} />
    </LocaleProvider>
  )
}
const active = () => screen.getByRole('option', { selected: true })
const field = () => screen.getByRole('combobox', { name: 'Поиск по чатам и проектам' })

test('before typing: «Новый чат» is active, then the recent chats with their day, the projects', () => {
  render(<Demo />)
  expect(screen.getByRole('dialog', { name: 'Поиск' })).toBeTruthy()
  expect(document.activeElement).toBe(field())
  expect(active().textContent).toBe('Новый чат')
  expect(field().getAttribute('aria-activedescendant')).toBe(active().id)
  const recent = screen.getByRole('group', { name: 'Недавние чаты' })
  expect([...recent.querySelectorAll('[role=option]')].map((row) => row.textContent)).toEqual([
    'Меню на осеньСегодняКафе',
    'Маршрут28 ноя',
  ])
  expect(screen.getByRole('group', { name: 'Проекты' })).toBeTruthy()
})

test('a query: the found part is marked, message matches come with their snippet and place', async () => {
  const user = userEvent.setup()
  render(<Demo ask={() => Promise.resolve(page)} />)
  await user.type(field(), 'меню')
  const chat = await screen.findByRole('group', { name: 'Чаты' })
  expect(chat.querySelector('mark')?.textContent).toBe('Меню')
  const hit = (await screen.findByRole('group', { name: 'В сообщениях' })).querySelector(
    '[role=option]',
  )!
  expect(hit.querySelector('.ui-search__snippet')?.textContent).toBe('ужин с меню в городе')
  expect(hit.querySelector('.ui-search__snippet mark')?.textContent).toBe('меню')
  expect(hit.querySelector('.ui-search__place')?.textContent).toBe('Ассистент · ещё 2 совпадения')
  expect(screen.getByRole('status').textContent).toBe('Найдено: 2')
})

test('arrows move and wrap, Enter opens the active row and closes the dialog', async () => {
  const user = userEvent.setup()
  const onPick = vi.fn()
  render(<Demo onPick={onPick} />)
  // A touch screen marks no row until a key has moved through them.
  const surface = document.querySelector('.ui-search')!
  expect(surface.hasAttribute('data-keys')).toBe(false)
  await user.keyboard('{ArrowUp}')
  expect(surface.hasAttribute('data-keys')).toBe(true)
  expect(active().textContent).toBe('Кафе')
  await user.keyboard('{ArrowDown}{ArrowDown}')
  expect(active().textContent).toContain('Меню на осень')
  await user.keyboard('{Enter}')
  expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ kind: 'chat', id: 'c1' }))
  expect(screen.queryByRole('dialog')).toBeNull()
})

test('nothing found is said and shown; a place that failed is not «nothing found»', async () => {
  const user = userEvent.setup()
  const first = render(<Demo ask={() => Promise.resolve({ hits: [] })} />)
  await user.type(field(), 'zzz')
  expect(await screen.findByText('Попробуйте другие слова')).toBeTruthy()
  expect(screen.getByRole('status').textContent).toBe('Ничего не найдено')
  first.unmount()
  render(<Demo ask={() => Promise.reject(new Error('offline'))} />)
  await user.type(field(), 'zzz')
  expect(await screen.findAllByText('Поиск по сообщениям недоступен')).not.toHaveLength(0)
  expect(screen.queryByText('Ничего не найдено')).toBeNull()
})

test('the clear button empties the field and keeps the focus in it; Esc closes', async () => {
  const user = userEvent.setup()
  render(<Demo />)
  await user.type(field(), 'ме')
  await user.click(screen.getByRole('button', { name: 'Очистить' }))
  expect((field() as HTMLInputElement).value).toBe('')
  expect(active().textContent).toBe('Новый чат')
  await user.keyboard('{Escape}')
  expect(screen.queryByRole('dialog')).toBeNull()
  await user.click(screen.getByRole('button', { name: /Поиск/ }))
  expect(screen.getByRole('dialog')).toBeTruthy()
})
