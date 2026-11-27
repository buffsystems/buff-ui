// @vitest-environment jsdom
// #972 (IA-11, C1-22): the search of a chat list also looks in the chats' text — in a project's
// list as on the machine's main one — and says when it is still asking or could not ask.
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import {
  ICON_NAMES,
  NativeProvider,
  SessionsScreen,
  type IconSet,
  type Install,
  type TextSearch,
} from '../src/native/index.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const install: Install = {
  id: 'm',
  kind: 'machine',
  name: 'laptop',
  status: { kind: 'online' },
  attention: 0,
}
const hit = {
  session: 's1',
  projectId: 'p',
  message: 'm1',
  title: 'Отчёт',
  before: 'реки несут ',
  match: 'соль',
  after: ' в океан',
}
const show = (search?: TextSearch, onOpenHit?: (h: typeof hit) => void) =>
  render(
    <NativeProvider icons={icons} locale="ru">
      <SessionsScreen
        install={install}
        status={install.status}
        project={{ id: 'p', name: 'shop', path: '/w', sessions: 1 }}
        sessions={[]}
        query="соль"
        {...(search ? { search } : {})}
        {...(onOpenHit ? { onOpenHit } : {})}
      />
    </NativeProvider>,
  )

test('no chat by title and nothing in the text is «nothing found»', () => {
  show({ hits: [] })
  expect(screen.getByText('Ничего не найдено')).toBeTruthy()
})

test('a match in a chat’s text is a row that opens that chat', () => {
  const onOpenHit = vi.fn()
  show({ hits: [hit] }, onOpenHit)
  expect(screen.queryByText('Ничего не найдено')).toBeNull()
  // The found word is marked among the words around it (C2-04).
  const word = screen.getByText('соль')
  expect(word.parentElement?.textContent).toBe('реки несут соль в океан')
  fireEvent.click(word)
  expect(onOpenHit).toHaveBeenCalledWith(hit)
})

test('asking and «could not ask» are said, not shown as nothing found', () => {
  const { unmount } = show({ hits: [], state: 'searching' })
  expect(screen.getByText('Ищем в тексте чатов…')).toBeTruthy()
  expect(screen.queryByText('Ничего не найдено')).toBeNull()
  unmount()
  show({ hits: [], state: 'failed' })
  expect(screen.getByText(/Поиск по тексту сейчас недоступен/)).toBeTruthy()
})
