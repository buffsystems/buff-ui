// @vitest-environment jsdom
// #1066: the one sidebar on the phone — the drawer of a paired computer or of the cloud, drawn
// from the shared map: the mark, the pairing with its state, the menu in its order, the view of
// the chats, the projects and the chats, the account's plate at the foot.
import { afterEach, expect, test } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import {
  ICON_NAMES,
  NativeProvider,
  SidebarDrawer,
  type IconSet,
  type Install,
} from '../src/native/index.ts'
import type { MachineDrawerContent } from '../src/native/screens/sidebar-machine.tsx'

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
const laptop: Install = {
  id: 'm',
  kind: 'machine',
  name: 'MacBook Pro',
  status: { kind: 'online' },
  attention: 0,
}
const NOW = Date.now()
const H = 3_600_000
const content = (
  more: Partial<MachineDrawerContent> = {},
): { kind: 'machine' } & MachineDrawerContent => ({
  kind: 'machine',
  surface: 'phone-window',
  view: 'projects',
  projects: [
    {
      id: 'site',
      name: 'Сайт кофейни',
      total: 5,
      chats: [
        {
          id: 'c1',
          title: 'Меню на осень',
          projectId: 'site',
          changedAt: NOW - 60_000,
          state: 'running',
        },
      ],
    },
    { id: 'report', name: 'Отчёт', chats: [] },
  ],
  chats: [
    {
      id: 'c1',
      title: 'Меню на осень',
      projectId: 'site',
      changedAt: NOW - 60_000,
      state: 'running',
    },
    { id: 'c2', title: 'Логотип', projectId: 'home', changedAt: NOW - 2 * H, state: 'unread' },
    { id: 'c3', title: 'План переезда', projectId: 'home', changedAt: NOW - 200 * H, pinned: true },
  ],
  ...more,
})
const rows = () =>
  screen
    .getAllByRole('button')
    .map((button) => button.getAttribute('aria-label') ?? button.textContent ?? '')

test('the menu is the shared one, in its order: a computer’s pages, no cloud’s', () => {
  const opened: string[] = []
  render(
    wrap(
      <SidebarDrawer
        installs={[laptop]}
        currentId="m"
        content={content()}
        onSelectSection={(id) => opened.push(id)}
        onSearch={() => opened.push('search')}
        onNewChat={() => opened.push('new')}
        {...footer}
      />,
    ),
  )
  const menu = ['Поиск', 'Автоматизации', 'Сценарии', 'Телефон', 'Настройки', 'Новый чат']
  expect(rows().filter((name) => menu.includes(name))).toEqual(menu)
  for (const gone of ['Результаты', 'Файлы', 'Самонастройка', 'Установки'])
    expect(screen.queryByText(gone)).toBeNull()
  fireEvent.click(screen.getByText('Поиск'))
  fireEvent.click(screen.getByText('Сценарии'))
  fireEvent.click(screen.getByText('Телефон'))
  fireEvent.click(screen.getByText('Новый чат'))
  // The mark at the top opens a new chat too.
  fireEvent.click(screen.getByRole('button', { name: 'Buff Code: Новый чат' }))
  expect(opened).toEqual(['search', 'workflows', 'phone', 'new', 'new'])
})

test('the usage row opens the usage page (#1112); without a handler it is no button', () => {
  const pressed: string[] = []
  const drawer = (onUsage?: () => void) =>
    wrap(
      <SidebarDrawer
        installs={[{ ...laptop, name: 'Облако Buff' }]}
        currentId="m"
        content={content({
          surface: 'phone-web',
          account: { name: 'chat966a', usage: { label: '5 часов', value: 0.59, figure: '59 %' } },
        })}
        onHome={() => {}}
        onAddInstall={() => {}}
        onSettings={() => pressed.push('settings')}
        {...(onUsage ? { onUsage } : {})}
      />,
    )
  const view = render(drawer(() => pressed.push('usage')))
  fireEvent.click(screen.getByRole('button', { name: 'Расход: 5 часов, 59 %' }))
  expect(pressed).toEqual(['usage'])
  view.rerender(drawer())
  expect(screen.queryByRole('button', { name: 'Расход: 5 часов, 59 %' })).toBeNull()
  expect(screen.getByText('59 %')).toBeTruthy()
})

// #976: «Пригласить друга» — a gift button right of the usage bar; without the bar, a marked row.
test('the invitation: a gift beside the usage bar, or a marked row without it; nothing while off', () => {
  const pressed: string[] = []
  const invite = { label: 'Скидка 500 ₽ вам и другу', badge: '−500 ₽' }
  const usage = { label: '5 часов', value: 0.59, figure: '59 %' }
  const drawer = (account: MachineDrawerContent['account']) =>
    wrap(
      <SidebarDrawer
        installs={[{ ...laptop, name: 'Облако Buff' }]}
        currentId="m"
        content={content({ surface: 'phone-web', ...(account ? { account } : {}) })}
        onHome={() => {}}
        onAddInstall={() => {}}
        onSettings={() => {}}
        onUsage={() => pressed.push('usage')}
        onInvite={() => pressed.push('invite')}
      />,
    )
  const view = render(drawer({ name: 'chat966a', usage, invite }))
  fireEvent.click(
    screen.getByRole('button', { name: 'Пригласить друга: Скидка 500 ₽ вам и другу' }),
  )
  expect(screen.queryByText('−500 ₽')).toBeNull()
  view.rerender(drawer({ name: 'chat966a', invite }))
  expect(screen.getByText('−500 ₽')).toBeTruthy()
  fireEvent.click(screen.getByText('Пригласить друга'))
  expect(pressed).toEqual(['invite', 'invite'])
  view.rerender(drawer({ name: 'chat966a', usage }))
  expect(screen.queryByText('Пригласить друга')).toBeNull()
  expect(screen.queryByRole('button', { name: /Пригласить друга/ })).toBeNull()
})

test('the cloud’s drawer has its results and files, and the account’s plate that opens the settings', () => {
  const pressed: string[] = []
  render(
    wrap(
      <SidebarDrawer
        installs={[{ ...laptop, name: 'Облако Buff' }]}
        currentId="m"
        content={content({
          surface: 'phone-web',
          account: {
            name: 'chat966a',
            usage: { label: '5 часов', value: 0.82, figure: '82 %', tone: 'warn' },
          },
        })}
        onHome={() => {}}
        onAddInstall={() => {}}
        onSettings={() => pressed.push('settings')}
      />,
    ),
  )
  expect(screen.getByText('Результаты')).toBeTruthy()
  expect(screen.getByText('Файлы')).toBeTruthy()
  expect(screen.queryByText('Телефон')).toBeNull()
  expect(screen.getByText('82 %')).toBeTruthy()
  fireEvent.click(screen.getByText('chat966a'))
  expect(pressed).toEqual(['settings'])
})

test('the pairing is named with its state; a press lists the computers to change it', () => {
  const chosen: string[] = []
  const other: Install = {
    ...laptop,
    id: 'w',
    name: 'workstation',
    status: { kind: 'offline', since: '14:20' },
  }
  render(
    wrap(
      <SidebarDrawer
        installs={[laptop, other]}
        currentId="m"
        content={content()}
        onSelectInstall={(id) => chosen.push(id)}
        {...footer}
      />,
    ),
  )
  fireEvent.click(
    screen.getByRole('button', { name: /^MacBook Pro, На связи\. Сменить компьютер$/ }),
  )
  fireEvent.click(screen.getByText('workstation'))
  expect(chosen).toEqual(['w'])
})

test('a press on a project opens its chats, the next one folds them; «+» and «⋯» act on it', () => {
  const did: string[] = []
  render(
    wrap(
      <SidebarDrawer
        installs={[laptop]}
        currentId="m"
        content={content()}
        onNewSession={(id) => did.push(`new:${id}`)}
        onOpenProject={(id) => did.push(`details:${id}`)}
        onRemoveProject={(id) => did.push(`remove:${id}`)}
        onSelectSession={(project, chat) => did.push(`open:${project}/${chat}`)}
        {...footer}
      />,
    ),
  )
  // #1068: the folder is the state — closed, then open — with no chevron beside it; a screen
  // reader is still told.
  const row = () => screen.getByRole('button', { name: 'Сайт кофейни' })
  expect(row().getAttribute('aria-expanded')).toBe('false')
  expect(row().querySelector('[data-icon="folder"]')).not.toBeNull()
  expect(row().querySelector('[data-icon^="chevron"]')).toBeNull()
  // Folded at first: its chat is not under it (it is no chat outside projects either).
  expect(screen.queryByText('Меню на осень')).toBeNull()
  fireEvent.click(screen.getByText('Сайт кофейни'))
  expect(row().getAttribute('aria-expanded')).toBe('true')
  expect(row().querySelector('[data-icon="folderOpen"]')).not.toBeNull()
  fireEvent.click(screen.getByText('Меню на осень'))
  // More chats than shown: a row leads to the project's page.
  expect(screen.getByText('Все чаты проекта (5)')).toBeTruthy()
  fireEvent.click(screen.getByText('Сайт кофейни'))
  expect(screen.queryByText('Меню на осень')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Новый чат в проекте: Сайт кофейни' }))
  fireEvent.click(screen.getByRole('button', { name: 'Действия с проектом: Сайт кофейни' }))
  fireEvent.click(screen.getByText('Подробнее'))
  fireEvent.click(screen.getByRole('button', { name: 'Действия с проектом: Сайт кофейни' }))
  fireEvent.click(screen.getByText('Удалить'))
  expect(did).toEqual(['open:site/c1', 'new:site', 'details:site', 'remove:site'])
})

test('«Недавние» shows every chat in one list and no projects; the choice is told to the host', () => {
  const views: string[] = []
  render(
    wrap(
      <SidebarDrawer
        installs={[laptop]}
        currentId="m"
        content={content()}
        onView={(view) => views.push(view)}
        {...footer}
      />,
    ),
  )
  // Under the projects: only the chats outside them, the pinned one first.
  expect(screen.getByText('Закреплённые')).toBeTruthy()
  expect(screen.getByText('Логотип')).toBeTruthy()
  fireEvent.click(screen.getByText('Недавние'))
  expect(views).toEqual(['recents'])
  expect(screen.queryByText('Сайт кофейни')).toBeNull()
  expect(screen.getByText('Меню на осень')).toBeTruthy()
  // A chat's state is said with its name.
  expect(screen.getByRole('button', { name: /^Агент работает, Меню на осень/ })).toBeTruthy()
  expect(screen.getByRole('button', { name: /^Есть новый ответ, Логотип/ })).toBeTruthy()
})

test('a chat with answers not seen says how many, whatever else its state is (#1233)', () => {
  const chat = (id: string, state: 'unread' | 'running', unread: number) => ({
    id,
    title: `Чат ${id}`,
    projectId: 'site',
    changedAt: NOW - 60_000,
    state,
    unread,
  })
  render(
    wrap(
      <SidebarDrawer
        installs={[laptop]}
        currentId="m"
        {...footer}
        content={content({
          view: 'recents',
          projects: [],
          chats: [chat('a', 'unread', 2), chat('b', 'running', 3)],
        })}
      />,
    ),
  )
  expect(screen.getByRole('button', { name: /^Новых ответов: 2, Чат a/ })).toBeTruthy()
  expect(
    screen.getByRole('button', { name: /^Агент работает, Новых ответов: 3, Чат b/ }),
  ).toBeTruthy()
})

test('a pinned chat that waits for the person shows it in the pin’s place (#1232)', () => {
  const pinned = { projectId: 'home', changedAt: NOW, pinned: true }
  const icon = (title: string) =>
    screen
      .getAllByRole('button')
      .find((button) => button.textContent?.includes(title))
      ?.querySelector('[data-icon]')
      ?.getAttribute('data-icon')
  render(
    wrap(
      <SidebarDrawer
        installs={[laptop]}
        currentId="m"
        content={content({
          view: 'recents',
          chats: [
            { ...pinned, id: 'w', title: 'Экспорт отчётов', state: 'waiting' },
            { ...pinned, id: 'd', title: 'План переезда', state: 'done' },
          ],
        })}
        {...footer}
      />,
    ),
  )
  expect(icon('Экспорт отчётов')).toBe('circleHelp')
  expect(icon('План переезда')).toBe('pin')
})
