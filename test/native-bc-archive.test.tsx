// @vitest-environment jsdom
// #1219: a chat leaves the list for the archive; it is restored or deleted from there alone.
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ICON_NAMES, NativeProvider, type IconSet } from '../src/native/index.ts'
import {
  ProjectsScreen,
  SessionActionsSheet,
  SessionsScreen,
} from '../src/native/screens/buffcode/index.ts'
import { machine, projects, sessions } from '../stories/mobile/fixtures-buffcode.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const wrap = (node: React.ReactNode) =>
  render(
    <NativeProvider icons={icons} locale="ru">
      {node}
    </NativeProvider>,
  )
const status = { kind: 'online' } as const
const old = { ...sessions[1]!, id: 'old', title: 'Старый чат' }

test('a listed chat is archived; an archived one is restored or deleted', () => {
  const onArchive = vi.fn()
  wrap(<SessionActionsSheet session={sessions[1]!} onArchive={onArchive} />)
  fireEvent.click(screen.getByText('В архив'))
  expect(onArchive).toHaveBeenCalledOnce()
  expect(screen.queryByText('Удалить')).toBeNull()
  cleanup()
  const onRestore = vi.fn()
  const onDelete = vi.fn()
  wrap(<SessionActionsSheet session={old} onRestore={onRestore} onDelete={onDelete} />)
  expect(screen.queryByText('В архив')).toBeNull()
  fireEvent.click(screen.getByText('Вернуть из архива'))
  fireEvent.click(screen.getByText('Удалить'))
  expect(onRestore).toHaveBeenCalledOnce()
  expect(onDelete).toHaveBeenCalledOnce()
})

test('the project’s archive is folded under its chats, and stands with no other chat left', () => {
  const onMore = vi.fn()
  const page = (list: typeof sessions, query = '') => (
    <SessionsScreen
      install={machine}
      status={status}
      project={projects[0]!}
      sessions={list}
      archived={[old]}
      query={query}
      onMore={onMore}
    />
  )
  wrap(page([]))
  expect(screen.queryByText('Старый чат')).toBeNull()
  fireEvent.click(screen.getByText('Архив · 1'))
  expect(screen.getByText('Старый чат')).toBeTruthy()
  fireEvent.click(screen.getByLabelText('Ещё'))
  expect(onMore).toHaveBeenCalledWith('old')
  cleanup()
  wrap(page(sessions, 'миграц'))
  expect(screen.queryByText('Архив · 1')).toBeNull()
})

test('«Недавние» keep the archive of every project; a chat in it opens in its own', () => {
  const onOpenSession = vi.fn()
  wrap(
    <ProjectsScreen
      install={machine}
      status={status}
      projects={projects}
      view="recent"
      onView={() => {}}
      recents={sessions}
      archived={[old]}
      onOpenSession={onOpenSession}
    />,
  )
  fireEvent.click(screen.getByText('Архив · 1'))
  fireEvent.click(screen.getByText('Старый чат'))
  expect(onOpenSession).toHaveBeenCalledWith(old.projectId, 'old')
})
