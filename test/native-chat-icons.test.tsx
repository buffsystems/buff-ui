// @vitest-environment jsdom
// The phone's pins and own icons (#1241): the pinned over the projects, the search by an icon, a
// finger held on a chat, the choice of an icon.
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { ICON_NAMES, NativeProvider, SidebarDrawer, type IconSet } from '../src/native/index.ts'
import { ChatIconSheet } from '../src/native/ChatIconSheets.tsx'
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
