// @vitest-environment jsdom
// #1226: how many background tasks a chat holds — in the lists and in the chat, on the phone and
// on the web — and stopping one, asked about first.
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { ICON_NAMES, NativeProvider, SessionScreen, type IconSet } from '../src/native/index.ts'
import { SessionGroups } from '../src/native/screens/buffcode/sessions.tsx'
import { BackgroundTasks, ChatRow } from '../src/react/index.ts'
import type { BackgroundTask, BcSession } from '../src/shared/chat-model.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const show = (children: ReactNode) =>
  render(
    <NativeProvider icons={icons} locale="ru">
      {children}
    </NativeProvider>,
  )
const session: BcSession = {
  id: 's',
  projectId: 'p',
  title: 'Чат',
  origin: 'phone',
  when: 'сейчас',
  group: 'today',
}
const install = {
  id: 'm',
  kind: 'machine' as const,
  name: 'laptop',
  status: { kind: 'online' as const },
  attention: 0,
}
const tasks: BackgroundTask[] = [
  { id: 't1', kind: 'command', title: 'Ждать CI', started: Date.now() - 252_000 },
  { id: 't2', kind: 'agent', title: 'Проверить вёрстку', sessionID: 'ses_child' },
]
const chat = (more: Partial<Parameters<typeof SessionScreen>[0]>) => (
  <SessionScreen
    install={install}
    status={install.status}
    session={session}
    project={{ id: 'p', name: 'shop', path: '/w', sessions: 1 }}
    items={[]}
    {...more}
  />
)
const WAITS = 'Когда задача закончится, агент продолжит сам.'

test('a list row counts the tasks while the agent works too; none — no mark', () => {
  const { container, unmount } = show(
    <SessionGroups sessions={[{ ...session, running: true, backgroundTasks: 2 }]} />,
  )
  expect(container.querySelector('[data-icon="layers"]')).not.toBeNull()
  expect(screen.getByText('2')).toBeTruthy()
  unmount()
  expect(
    show(<SessionGroups sessions={[session]} />).container.querySelector('[data-icon="layers"]'),
  ).toBeNull()
})

test('the chat names the count; that the agent goes on by itself — only once the turn is over', () => {
  const { unmount } = show(chat({ running: true, backgroundTasks: tasks }))
  expect(screen.getByText('Фоновые задачи: 2')).toBeTruthy()
  expect(screen.queryByText(WAITS)).toBeNull()
  unmount()
  show(chat({ background: true, backgroundTasks: tasks }))
  expect(screen.getByText(WAITS)).toBeTruthy()
  // One line says it, not two (#1215's note is for a machine that names no tasks).
  expect(screen.queryByText(/^Ждёт фоновую задачу/)).toBeNull()
})

test('a press lists the tasks; an agent opens its chat, a stop is asked about first', () => {
  const onStopBackgroundTask = vi.fn()
  const onOpenSubagent = vi.fn()
  show(chat({ backgroundTasks: tasks, onStopBackgroundTask, onOpenSubagent }))
  fireEvent.click(screen.getByText('Фоновые задачи: 2'))
  expect(screen.getByText(/^Команда · 4 мин 1\d с$/)).toBeTruthy()
  fireEvent.click(screen.getByLabelText('Остановить: Ждать CI'))
  expect(onStopBackgroundTask).not.toHaveBeenCalled()
  expect(screen.getByText('Остановить задачу?')).toBeTruthy()
  fireEvent.click(screen.getByText('Остановить'))
  expect(onStopBackgroundTask).toHaveBeenCalledWith('t1')
  fireEvent.click(screen.getByText('Проверить вёрстку'))
  expect(onOpenSubagent).toHaveBeenCalledWith('ses_child')
})

test('the web: the row says the count, the chat lists the tasks and asks before a stop', () => {
  render(
    <ChatRow title="Чат" backgroundTasks={2}>
      <a href="#/c" />
    </ChatRow>,
  )
  expect(screen.getByRole('img', { name: 'Фоновые задачи: 2' }).textContent).toBe('2')
  const onStop = vi.fn()
  render(<BackgroundTasks tasks={tasks} waits onStop={onStop} />)
  fireEvent.click(screen.getByRole('button', { name: 'Фоновые задачи: 2' }))
  fireEvent.click(screen.getByRole('button', { name: 'Остановить: Ждать CI' }))
  expect(onStop).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Остановить' }))
  expect(onStop).toHaveBeenCalledWith('t1')
})
