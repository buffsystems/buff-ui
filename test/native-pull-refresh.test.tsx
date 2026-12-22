// @vitest-environment jsdom
// #1220: every list of chats on the phone is pulled down to refresh — a project's page (an empty
// one too), the machine's main screen, the drawers. The spinner stands only while the host says so.
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import {
  ICON_NAMES,
  NativeProvider,
  ProjectsScreen,
  SessionsScreen,
  SidebarDrawer,
  type BcSession,
  type IconSet,
  type Install,
} from '../src/native/index.ts'

// react-native-web draws no refresh control: here it is a button that pulls.
vi.mock('react-native', async (original) => ({
  ...(await original<typeof import('react-native')>()),
  RefreshControl: (p: { refreshing: boolean; onRefresh?: () => void; children?: ReactNode }) => (
    <div>
      <button aria-label="pull" aria-busy={p.refreshing} onClick={p.onRefresh} />
      {p.children}
    </div>
  ),
}))

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const wrap = (children: ReactNode) => (
  <NativeProvider icons={icons} locale="ru">
    {children}
  </NativeProvider>
)
const machine: Install = {
  id: 'm',
  kind: 'machine',
  name: 'MacBook',
  status: { kind: 'online' },
  attention: 0,
}
const chat: BcSession = {
  id: 's1',
  projectId: 'api',
  title: 'Поиск по меню',
  origin: 'phone',
  when: '12:40',
  group: 'today',
}
const footer = { onHome() {}, onSettings() {}, onAddInstall() {} }

/** Pulls the only list on the screen; whether its spinner stood before the pull. */
const pull = () => {
  const control = screen.getByRole('button', { name: 'pull' })
  const busy = control.getAttribute('aria-busy')
  fireEvent.click(control)
  return busy === 'true'
}

const lists: Record<string, (p: { refreshing: boolean; onRefresh?: () => void }) => ReactNode> = {
  'a project page': (p) => (
    <SessionsScreen install={machine} status={machine.status} sessions={[chat]} {...p} />
  ),
  'an empty project page': (p) => (
    <SessionsScreen install={machine} status={machine.status} sessions={[]} {...p} />
  ),
  'the main screen': (p) => (
    <ProjectsScreen install={machine} status={machine.status} projects={[]} {...p} />
  ),
  'the machine drawer': (p) => (
    <SidebarDrawer
      installs={[machine]}
      currentId="m"
      content={{
        kind: 'machine',
        surface: 'phone-window',
        view: 'recents',
        projects: [],
        chats: [],
      }}
      {...footer}
      {...p}
    />
  ),
  'the start drawer': (p) => (
    <SidebarDrawer
      installs={[machine]}
      content={{ kind: 'start', signedIn: true, recents: [] }}
      {...footer}
      {...p}
    />
  ),
}

test.each(Object.entries(lists))('%s is pulled to refresh', (_name, list) => {
  const onRefresh = vi.fn()
  const { rerender } = render(wrap(list({ refreshing: false, onRefresh })))
  expect(pull()).toBe(false)
  expect(onRefresh).toHaveBeenCalledTimes(1)
  rerender(wrap(list({ refreshing: true, onRefresh })))
  expect(pull()).toBe(true)
})

test.each(Object.entries(lists))('%s without a host refresh is not pulled', (_name, list) => {
  render(wrap(list({ refreshing: false })))
  expect(screen.queryByRole('button', { name: 'pull' })).toBeNull()
})
