// @vitest-environment jsdom
// #696: a section's project is picked in the drawer, not on the page.
import { afterEach, expect, test } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { ICON_NAMES, NativeProvider, SidebarDrawer, type IconSet } from '../src/native/index.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const wrap = (children: ReactNode) => (
  <NativeProvider icons={icons} locale="ru">
    {children}
  </NativeProvider>
)

const footer = { onHome() {}, onSettings() {}, onAddInstall() {} }

test("the drawer shows the open section's project and picks another", () => {
  let picked = 0
  render(
    wrap(
      <SidebarDrawer
        installs={[
          { id: 'a', kind: 'saas', name: 'Acme', status: { kind: 'online' }, attention: 0 },
        ]}
        currentId="a"
        content={{
          kind: 'cabinet',
          sections: [{ id: 'ask', label: 'Спросить', icon: 'circleHelp' }],
          selected: 'ask',
          project: { id: 'o/acme-api', name: 'acme-api', kind: 'dev' },
        }}
        onPickProject={() => picked++}
        {...footer}
      />,
    ),
  )
  fireEvent.click(screen.getByText('acme-api'))
  expect(picked).toBe(1)
})

test('every footer row of the drawer answers a tap (#696); its name leads home (#1009)', () => {
  const pressed: string[] = []
  render(
    wrap(
      <SidebarDrawer
        installs={[]}
        onHome={() => pressed.push('home')}
        onSettings={() => pressed.push('settings')}
        onAddInstall={() => pressed.push('add')}
      />,
    ),
  )
  fireEvent.click(screen.getByRole('button', { name: 'Buff — на главный экран' }))
  fireEvent.click(screen.getByText('Настройки'))
  // #1007: «add» is the «+» by the installs' heading.
  fireEvent.click(screen.getByRole('button', { name: 'Добавить установку' }))
  expect(pressed).toEqual(['home', 'settings', 'add'])
  // Little room on a phone: no «Главная», no notifications, no account row in the drawer.
  for (const gone of ['Главная', 'Уведомления', 'Добавить установку'])
    expect(screen.queryByText(gone)).toBeNull()
})

// #922: Recents — сессии машины одним списком, как их упорядочило приложение; под названием — дата
// последнего сообщения, без проекта; тап открывает сессию её проекта.
test("the machine's recents: in the given order, each dated, a tap opens it in its project", () => {
  const opened: string[] = []
  render(
    wrap(
      <SidebarDrawer
        installs={[
          { id: 'm', kind: 'machine', name: 'Mac', status: { kind: 'online' }, attention: 0 },
        ]}
        currentId="m"
        content={{
          kind: 'machine',
          projects: [{ id: 'p1', name: 'shop', sessions: [] }],
          totalSessions: 2,
          recents: [
            { id: 's2', projectId: 'p2', title: 'Корзина', when: '17:32', running: true },
            { id: 's1', projectId: 'p1', title: 'Каталог', when: '3 нояб.' },
          ],
        }}
        onSelectSession={(project, session) => opened.push(`${project}/${session}`)}
        {...footer}
      />,
    ),
  )
  expect(screen.getByText('Недавние')).toBeTruthy()
  const rows = screen
    .getAllByRole('button')
    .filter((b) => ['Корзина', 'Каталог'].includes(b.getAttribute('aria-label') ?? ''))
  expect(rows.map((b) => b.getAttribute('aria-label'))).toEqual(['Корзина', 'Каталог'])
  expect(screen.getByText('17:32')).toBeTruthy()
  expect(screen.getByText('3 нояб.')).toBeTruthy()
  fireEvent.click(screen.getByText('Каталог'))
  expect(opened).toEqual(['p1/s1'])
})

// #952: проект в меню машины нажимается — первое нажатие раскрывает его сессии деревом, повторное
// ведёт на страницу сессий проекта; «+» остаётся отдельной кнопкой.
const machineDrawer = (
  over: Partial<Parameters<typeof SidebarDrawer>[0]> = {},
  expanded?: string,
  log: string[] = [],
) =>
  wrap(
    <SidebarDrawer
      installs={[
        { id: 'm', kind: 'machine', name: 'Mac', status: { kind: 'online' }, attention: 0 },
      ]}
      currentId="m"
      content={{
        kind: 'machine',
        totalSessions: 9,
        ...(expanded ? { expanded } : {}),
        projects: [
          {
            id: 'p1',
            name: 'shop',
            total: 7,
            sessions: [
              { id: 's1', title: 'Каталог', running: true },
              { id: 's2', title: 'Корзина' },
            ],
          },
          { id: 'p2', name: 'blog', total: 0, sessions: [] },
          { id: 'p3', name: 'docs', total: 2, sessions: [], loading: true },
        ],
      }}
      onSelectSession={(project, session) => log.push(`session ${project}/${session}`)}
      onOpenProject={(project) => log.push(`project ${project}`)}
      onNewSession={(project) => log.push(`new ${project}`)}
      {...footer}
      {...over}
    />,
  )

test('a project is closed at first; a tap opens its sessions, a tap on a session opens it', () => {
  const log: string[] = []
  render(machineDrawer({}, undefined, log))
  expect(screen.queryByText('Каталог')).toBeNull()
  fireEvent.click(screen.getByText('shop'))
  expect(log).toEqual([])
  expect(screen.getByText('Каталог')).toBeTruthy()
  expect(screen.getByText('Корзина')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'shop' }).getAttribute('aria-expanded')).toBe('true')
  fireEvent.click(screen.getByText('Корзина'))
  expect(log).toEqual(['session p1/s2'])
})

test('a second tap on the open project goes to the page of its sessions', () => {
  const log: string[] = []
  render(machineDrawer({}, undefined, log))
  fireEvent.click(screen.getByText('shop'))
  fireEvent.click(screen.getByText('shop'))
  expect(log).toEqual(['project p1'])
})

test('one project is open at a time; the one the menu was opened from is open already', () => {
  render(machineDrawer({}, 'p1'))
  expect(screen.getByText('Каталог')).toBeTruthy()
  fireEvent.click(screen.getByText('blog'))
  expect(screen.queryByText('Каталог')).toBeNull()
  expect(screen.getByText('Чатов пока нет')).toBeTruthy()
})

test('an open project says when its sessions are still coming, and leads to the rest of them', () => {
  const log: string[] = []
  render(machineDrawer({}, 'p3', log))
  expect(screen.getByText('Загрузка…')).toBeTruthy()
  expect(screen.queryByText('Чатов пока нет')).toBeNull()
  fireEvent.click(screen.getByText('shop'))
  // Показаны две из семи — остальные на странице проекта.
  fireEvent.click(screen.getByText('Все чаты проекта (7)'))
  expect(log).toEqual(['project p1'])
})

test('the plus of a project still starts a new session and does not open the project', () => {
  const log: string[] = []
  render(machineDrawer({}, undefined, log))
  fireEvent.click(screen.getAllByRole('button', { name: 'Новый чат' })[0]!)
  expect(log).toEqual(['new p1'])
  expect(screen.queryByText('Каталог')).toBeNull()
})
