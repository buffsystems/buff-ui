// @vitest-environment jsdom
// #938: the machine's main screen has two views — the recent sessions of all the projects (the
// ones that wait for the person, then the running ones first; a search) and the projects in the
// order the person picked.
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import {
  ICON_NAMES,
  NativeProvider,
  ProjectsScreen,
  type BcProject,
  type BcSession,
  type IconSet,
  type Install,
} from '../src/native/index.ts'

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
const status = { kind: 'online' } as const
const projects: BcProject[] = [
  { id: 'api', name: 'shop-api', path: '~/shop-api', sessions: 2, lastActive: '5 мин назад' },
  { id: 'web', name: 'shop-web', path: '~/shop-web', sessions: 1, lastActive: 'вчера' },
]
const session = (id: string, projectId: string, more: Partial<BcSession> = {}): BcSession => ({
  id,
  projectId,
  title: `Сессия ${id}`,
  origin: 'window',
  when: '12:40',
  group: 'today',
  project: projectId === 'api' ? 'shop-api' : 'shop-web',
  ...more,
})
const recents = [
  session('old', 'web', { group: 'older' }),
  session('run', 'api', { running: true }),
  session('ask', 'web', { attention: 1 }),
  session('today', 'api'),
]

const order = (texts: string[]) => {
  const body = document.body.textContent ?? ''
  return texts.map((text) => body.indexOf(text))
}

test('the recent view leads with the sessions that wait, then the running ones, then by day', () => {
  render(
    wrap(
      <ProjectsScreen
        install={machine}
        status={status}
        projects={projects}
        view="recent"
        onView={() => {}}
        recents={recents}
      />,
    ),
  )
  const at = order(['Ждут вас', 'Сессия ask', 'В работе', 'Сессия run', 'сегодня', 'Раньше'])
  expect(at.every((i) => i >= 0)).toBe(true)
  expect([...at].sort((a, b) => a - b)).toEqual(at)
  // Each row names its project: the list spans projects.
  expect(screen.getAllByText(/shop-web · .*12:40/)).toHaveLength(2)
  // The projects are not listed in this view.
  expect(screen.queryByText('~/shop-api')).toBeNull()
  expect(screen.queryByText(/чатов: 2/)).toBeNull()
})

test('a tap on a recent session opens it in its project', () => {
  const onOpenSession = vi.fn()
  render(
    wrap(
      <ProjectsScreen
        install={machine}
        status={status}
        projects={projects}
        view="recent"
        onView={() => {}}
        recents={recents}
        onOpenSession={onOpenSession}
      />,
    ),
  )
  fireEvent.click(screen.getByText('Сессия ask'))
  expect(onOpenSession).toHaveBeenCalledWith('web', 'ask')
})

test('the view switches by the tabs', () => {
  const onView = vi.fn()
  render(
    wrap(
      <ProjectsScreen
        install={machine}
        status={status}
        projects={projects}
        view="recent"
        onView={onView}
        recents={recents}
      />,
    ),
  )
  fireEvent.click(screen.getByRole('tab', { name: 'Проекты' }))
  expect(onView).toHaveBeenCalledWith('projects')
})

test('a search with no match says so and keeps the field', () => {
  render(
    wrap(
      <ProjectsScreen
        install={machine}
        status={status}
        projects={projects}
        view="recent"
        onView={() => {}}
        recents={[]}
        query="нет такой"
      />,
    ),
  )
  expect(screen.getByText('Ничего не найдено')).toBeTruthy()
  expect(screen.getByPlaceholderText('Поиск по чатам и проектам')).toBeTruthy()
})

test('the projects view names its order and lets the person pick another', () => {
  const onSort = vi.fn()
  render(
    wrap(
      <ProjectsScreen
        install={machine}
        status={status}
        projects={projects}
        view="projects"
        onView={() => {}}
        sort="recent"
        onSort={onSort}
      />,
    ),
  )
  expect(screen.getByText(/чатов: 2/)).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Сортировка: По последнему чату' }))
  fireEvent.click(screen.getByRole('radio', { name: 'По названию' }))
  expect(onSort).toHaveBeenCalledWith('name')
  expect(screen.queryByRole('radio', { name: 'По названию' })).toBeNull()
})

test('without the views the screen lists the projects alone', () => {
  render(wrap(<ProjectsScreen install={machine} status={status} projects={projects} />))
  expect(screen.queryByRole('tab')).toBeNull()
  expect(screen.getByText(/чатов: 2/)).toBeTruthy()
})

test('more recent sessions than shown are asked for by «Show more»', () => {
  const onMoreRecents = vi.fn()
  render(
    wrap(
      <ProjectsScreen
        install={machine}
        status={status}
        projects={projects}
        view="recent"
        onView={() => {}}
        recents={recents}
        onMoreRecents={onMoreRecents}
      />,
    ),
  )
  fireEvent.click(screen.getByRole('button', { name: 'Показать ещё' }))
  expect(onMoreRecents).toHaveBeenCalledTimes(1)
})

// #993: a cloud account with no chat yet is shown where a chat starts, with a few things to ask.
// The operator keeps them now: the host's offers stand in place of the built-in four.
const cloud: Install = { ...machine, cloud: true }
const first = (more: Record<string, unknown> = {}) =>
  render(
    wrap(
      <ProjectsScreen
        install={cloud}
        status={status}
        projects={[]}
        view="recent"
        onView={() => {}}
        recents={[]}
        onNewSession={() => {}}
        {...more}
      />,
    ),
  )

test('a cloud account with no chat: the host’s offers start a chat with the whole request', () => {
  const onStart = vi.fn()
  first({
    onStart,
    starters: [
      { id: '7', label: 'Найди лишние подписки', prompt: 'Найди в моей выписке все подписки.' },
    ],
  })
  expect(screen.queryByText('Нарисуй логотип для кофейни')).toBeNull()
  fireEvent.click(screen.getByText('Найди лишние подписки'))
  expect(onStart).toHaveBeenCalledWith('Найди в моей выписке все подписки.')
})

test('a cloud account with no chat and no offers from the host: the built-in starters', () => {
  const onStart = vi.fn()
  first({ onStart })
  fireEvent.click(screen.getByText('Нарисуй логотип для кофейни'))
  expect(onStart).toHaveBeenCalledWith('Нарисуй логотип для кофейни')
})

test('the chats are found by their own icon beside the switch, those not shown yet too (#1241)', () => {
  const rocket = { type: 'emoji', emoji: '🚀' } as const
  const onOpenSession = vi.fn()
  const old = { ...recents[0]!, id: 'old', projectId: 'api', title: 'Давний чат', icon: rocket }
  const home = (marked: BcSession[]) =>
    wrap(
      <ProjectsScreen
        install={machine}
        status={status}
        projects={projects}
        view="recent"
        onView={() => {}}
        recents={recents}
        marked={marked}
        onOpenSession={onOpenSession}
      />,
    )
  const { rerender } = render(home([]))
  expect(screen.queryByRole('button', { name: 'Найти по иконке' })).toBeNull()
  rerender(home([old]))
  fireEvent.click(screen.getByRole('button', { name: 'Найти по иконке' }))
  fireEvent.click(screen.getByRole('button', { name: '🚀, 1' }))
  expect(screen.queryByText('Сессия ask')).toBeNull()
  fireEvent.click(screen.getByText('Давний чат'))
  expect(onOpenSession).toHaveBeenCalledWith('api', 'old')
  // The last chat with the icon lost it: every chat again.
  rerender(home([]))
  expect(screen.getByText('Сессия ask')).toBeTruthy()
})
