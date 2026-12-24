// @vitest-environment jsdom
// The phone's pins and own icons (#1241): the pinned over the projects, the search by an icon, a
// finger held on a chat, the choice of an icon.
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { ICON_NAMES, NativeProvider, SidebarDrawer, type IconSet } from '../src/native/index.ts'
import { ChatIconSheet } from '../src/native/ChatIconSheets.tsx'
import { SessionsScreen, ViewMenu } from '../src/native/screens/buffcode/index.ts'
import type { BcSession } from '../src/native/screens/buffcode/model.ts'
import type { DrawerChat } from '../src/native/screens/sidebar-machine.tsx'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const rocket = { type: 'emoji', emoji: '🚀' } as const
const chat = (id: string, projectId: string, more: Partial<DrawerChat> = {}): DrawerChat => ({
  id,
  title: `Чат ${id}`,
  projectId,
  changedAt: Date.now(),
  ...more,
})

function drawer(onChatMore = vi.fn()) {
  render(
    <NativeProvider icons={icons} locale="ru">
      <SidebarDrawer
        installs={[
          { id: 'm', kind: 'machine', name: 'MacBook', status: { kind: 'online' }, attention: 0 },
        ]}
        currentId="m"
        onHome={() => {}}
        onSettings={() => {}}
        onAddInstall={() => {}}
        onChatMore={onChatMore}
        content={{
          kind: 'machine',
          surface: 'phone-window',
          view: 'projects',
          expanded: 'site',
          projects: [
            {
              id: 'site',
              name: 'Сайт',
              chats: [
                chat('b', 'site', { pinned: true, pinOrder: 1 }),
                chat('c', 'site', { icon: rocket }),
              ],
            },
          ],
          chats: [
            chat('a', 'home', { pinned: true, pinOrder: 0, icon: rocket }),
            chat('d', 'home'),
          ],
        }}
      />
    </NativeProvider>,
  )
  return onChatMore
}
const titles = () => screen.queryAllByText(/^Чат /).map((el) => el.textContent)

test('the pinned come first, in the order they were pinned, and nowhere else', () => {
  drawer()
  expect(titles()).toEqual(['Чат a', 'Чат b', 'Чат c', 'Чат d'])
  const all = document.body.textContent ?? ''
  expect(all.indexOf('Чат b')).toBeLessThan(all.indexOf('Сайт'))
})

test('the search by an icon leaves its chats alone, whatever project they are in', () => {
  drawer()
  fireEvent.click(screen.getByRole('button', { name: 'Найти по иконке' }))
  fireEvent.click(screen.getByRole('button', { name: '🚀, 2' }))
  expect(titles().sort()).toEqual(['Чат a', 'Чат c'])
  fireEvent.click(screen.getByRole('button', { name: 'Найти по иконке' }))
  fireEvent.click(screen.getByRole('button', { name: 'Показать все чаты' }))
  expect(titles()).toHaveLength(4)
})

test('the start drawer: every pinned chat over the projects, its own icon before the name', () => {
  const recent = (id: string, more: object = {}) => ({
    id,
    title: `Чат ${id}`,
    when: '14:02',
    place: 'Buff',
    installId: 'm',
    projectId: 'p',
    ...more,
  })
  render(
    <NativeProvider icons={icons} locale="ru">
      <SidebarDrawer
        installs={[]}
        currentId=""
        onHome={() => {}}
        onSettings={() => {}}
        onAddInstall={() => {}}
        content={{
          kind: 'start',
          signedIn: true,
          projects: [{ id: 'p', name: 'Сайт' }],
          recents: [recent('a'), recent('b', { pinned: true, icon: rocket })],
        }}
      />
    </NativeProvider>,
  )
  expect(titles()).toEqual(['Чат b', 'Чат a'])
  const all = document.body.textContent ?? ''
  expect(all.indexOf('🚀')).toBeLessThan(all.indexOf('Сайт'))
})

test('a chosen icon is told in the colour picked', () => {
  const onPick = vi.fn()
  render(
    <NativeProvider icons={icons} locale="ru">
      <ChatIconSheet
        value={{ type: 'lucide', name: 'Bug', color: 'red' }}
        choices={{ emoji: [], icons: [{ id: 'Rocket', words: 'ракета' }] }}
        onPick={onPick}
      />
    </NativeProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Синий' }))
  expect(onPick).toHaveBeenLastCalledWith({ type: 'lucide', name: 'Bug', color: 'blue' }, false)
  fireEvent.click(screen.getByRole('button', { name: 'Rocket' }))
  expect(onPick).toHaveBeenLastCalledWith({ type: 'lucide', name: 'Rocket', color: 'blue' }, true)
})

// #1263: what was picked lately stands over the list, until a search.
test('the sheet shows the icons picked lately first, in their colours', () => {
  const onPick = vi.fn()
  const bug = { type: 'lucide', name: 'Bug', color: 'red' } as const
  render(
    <NativeProvider icons={icons} locale="ru">
      <ChatIconSheet
        choices={{
          emoji: [{ title: 'Природа', items: [{ id: '🍂', words: 'листья' }] }],
          icons: [{ id: 'Rocket', words: 'ракета' }],
        }}
        recent={[bug, rocket]}
        onPick={onPick}
      />
    </NativeProvider>,
  )
  const picks = () =>
    screen
      .getAllByRole('button')
      .map((el) => el.getAttribute('aria-label'))
      .filter((name) => ['🚀', '🍂', 'Bug', 'Rocket'].includes(name ?? ''))
  expect(screen.getByText('Недавние')).toBeTruthy()
  expect(picks()).toEqual(['🚀', '🍂'])
  fireEvent.click(screen.getByText('Иконки'))
  expect(picks()).toEqual(['Bug', 'Rocket'])
  fireEvent.click(screen.getByRole('button', { name: 'Bug' }))
  expect(onPick).toHaveBeenLastCalledWith(bug, true)
  fireEvent.change(screen.getByPlaceholderText('Найти иконку'), { target: { value: 'ракета' } })
  expect(screen.queryByText('Недавние')).toBeNull()
})

const row = (id: string, more: Partial<BcSession> = {}): BcSession => ({
  id,
  projectId: 'site',
  title: `Чат ${id}`,
  when: '14:02',
  origin: 'phone',
  group: 'today',
  running: false,
  ...more,
})
function projectPage(query = '') {
  const old = row('c', { icon: rocket, group: 'older' })
  const all = [row('a', { icon: rocket }), row('b')]
  const onOpen = vi.fn()
  const page = (q: string) => (
    <NativeProvider icons={icons} locale="ru">
      <SessionsScreen
        install={{
          id: 'm',
          kind: 'machine',
          name: 'MacBook',
          status: { kind: 'online' },
          attention: 0,
        }}
        status={{ kind: 'online' }}
        sessions={all.filter((s) => s.title.includes(q))}
        marked={[all[0]!, old]}
        query={q}
        onOpen={onOpen}
        search={{
          hits: ['a', 'b'].map((session) => ({
            session,
            projectId: 'site',
            message: 'm1',
            title: `Найдено ${session}`,
            before: '',
            match: 'слово',
            after: '',
          })),
        }}
      />
    </NativeProvider>
  )
  const { rerender } = render(page(query))
  return { onOpen, ask: (q: string) => rerender(page(q)) }
}

test('a project page finds its chats by an icon, beside the search and together with it (#1257)', () => {
  const { onOpen, ask } = projectPage()
  expect(titles()).toEqual(['Чат a', 'Чат b'])
  fireEvent.click(screen.getByRole('button', { name: 'Найти по иконке' }))
  fireEvent.click(screen.getByRole('button', { name: '🚀, 2' }))
  expect(titles()).toEqual(['Чат a', 'Чат c'])
  expect(screen.queryByText('Найдено a')).not.toBeNull()
  expect(screen.queryByText('Найдено b')).toBeNull()
  fireEvent.click(screen.getByText('Чат c'))
  expect(onOpen).toHaveBeenCalledWith('c')
  ask('Чат c')
  expect(titles()).toEqual(['Чат c'])
  ask('')
  fireEvent.click(screen.getByRole('button', { name: 'Найти по иконке' }))
  fireEvent.click(screen.getByRole('button', { name: 'Показать все чаты' }))
  expect(titles()).toEqual(['Чат a', 'Чат b'])
})

test("the chat's own menu offers its icon only where it can be changed (#1257)", () => {
  const onIcon = vi.fn()
  const menu = (more: object) => (
    <NativeProvider icons={icons} locale="ru">
      <ViewMenu {...more} />
    </NativeProvider>
  )
  const { rerender } = render(menu({}))
  expect(screen.queryByText('Сменить иконку')).toBeNull()
  rerender(menu({ onIcon }))
  fireEvent.click(screen.getByText('Сменить иконку'))
  expect(onIcon).toHaveBeenCalledOnce()
})
