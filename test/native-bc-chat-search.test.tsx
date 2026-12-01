// @vitest-environment jsdom
// The chat search on the phone (#1032): the same groups as the dialog's, as a screen.
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import {
  ChatSearchScreen,
  ICON_NAMES,
  NativeProvider,
  SearchField,
  type ChatSearch,
  type IconSet,
} from '../src/native/index.ts'
import { searchGroups, type SearchHit } from '../src/shared/search/index.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const NOW = new Date(2026, 10, 30, 15).getTime()
const chats = [{ id: 'c1', title: 'Меню на осень', updated: NOW, projectId: 'p1', project: 'Кафе' }]
const hit: SearchHit = {
  chat: 'c2',
  message: 'm7',
  title: 'Маршрут',
  role: 'user',
  time: NOW - 86_400_000,
  before: 'ужин с ',
  match: 'меню',
  after: '',
  more: 1,
}

function search(
  over: Partial<ChatSearch> & { query?: string; hits?: SearchHit[] } = {},
): ChatSearch {
  const query = over.query ?? ''
  return {
    query,
    setQuery: vi.fn(),
    groups: searchGroups({
      query,
      chats,
      projects: [{ id: 'p1', name: 'Кафе' }],
      actions: [{ id: 'newChat', label: 'Новый чат', lead: true }],
      hits: over.hits ?? [],
    }),
    text: 'off',
    more: vi.fn(),
    loadingMore: false,
    ...over,
  }
}
const show = (value: ChatSearch, onPick = vi.fn(), locale: 'ru' | 'en' = 'ru') => {
  render(
    <NativeProvider scheme="light" locale={locale} icons={icons}>
      <ChatSearchScreen search={value} onPick={onPick} now={NOW} />
    </NativeProvider>,
  )
  return onPick
}

test('before typing: a new chat, the recent chats, the projects; a row opens what it names', () => {
  const onPick = show(search())
  expect(screen.getByPlaceholderText('Поиск по чатам и проектам')).toBeTruthy()
  expect(screen.getByText('Недавние чаты')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Меню на осень, Сегодня' }))
  expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ kind: 'chat', id: 'c1' }))
  fireEvent.click(screen.getByRole('button', { name: 'Новый чат' }))
  expect(onPick).toHaveBeenLastCalledWith(
    expect.objectContaining({ kind: 'action', id: 'newChat' }),
  )
})

test('a query: message matches with the snippet, who said it and how many more', () => {
  show(search({ query: 'меню', hits: [hit], text: 'done' }))
  expect(screen.getByText('В сообщениях')).toBeTruthy()
  const row = screen.getByRole('button', { name: 'Маршрут, Вчера' })
  expect(row.textContent).toContain('ужин с меню')
  expect(row.textContent).toContain('Вы · ещё 1 совпадение')
})

test('asking, failing and finding nothing are three different things', () => {
  show(search({ query: 'меню', text: 'searching' }))
  expect(screen.getByText('Ищем в сообщениях…')).toBeTruthy()
  cleanup()
  show(search({ query: 'zzz', text: 'failed' }))
  expect(screen.getByText('Поиск по сообщениям недоступен')).toBeTruthy()
  expect(screen.queryByText('Ничего не найдено')).toBeNull()
  cleanup()
  show(search({ query: 'zzz', text: 'done' }), vi.fn(), 'en')
  expect(screen.getByText('Nothing found')).toBeTruthy()
  expect(screen.getByText('Try other words')).toBeTruthy()
})

test('the way in is a button shaped as the field', () => {
  const onPress = vi.fn()
  render(
    <NativeProvider scheme="light" locale="en" icons={icons}>
      <SearchField onPress={onPress} />
    </NativeProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Search chats and projects' }))
  expect(onPress).toHaveBeenCalled()
})
