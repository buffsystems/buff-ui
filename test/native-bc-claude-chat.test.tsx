// @vitest-environment jsdom
// autonomous-dev/cloud-front#1198: a chat started in Claude Code is watched on the phone, not
// continued — the note stands where the composer was, says why, and offers a branch or a new chat.
import { afterEach, expect, test } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps, ReactNode } from 'react'
import { ICON_NAMES, NativeProvider, type IconSet } from '../src/native/index.ts'
import { ClaudeChatNote, SessionScreen } from '../src/native/screens/buffcode/index.ts'
import { base } from '../stories/mobile/BuffCodeSession.stories.tsx'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const wrap = (children: ReactNode, locale: 'ru' | 'en' = 'ru') => (
  <NativeProvider icons={icons} locale={locale}>
    {children}
  </NativeProvider>
)
type Props = ComponentProps<typeof ClaudeChatNote>
const note = (p: Partial<Props> = {}, locale: 'ru' | 'en' = 'ru') =>
  render(wrap(<ClaudeChatNote {...p} />, locale))

test('the note says where the chat continues and how to go on here', () => {
  note()
  expect(screen.getByText('Чат начат в Claude Code')).toBeTruthy()
  expect(screen.getByText(/Продолжить его можно только в Claude Code/)).toBeTruthy()
  expect(screen.getByText(/сделайте ветку или начните новый чат/)).toBeTruthy()
})

test('the same in English', () => {
  note({}, 'en')
  expect(screen.getByText('This chat was started in Claude Code')).toBeTruthy()
  expect(screen.getByText(/It continues only in Claude Code/)).toBeTruthy()
})

test('a branch and a new chat are its two actions', () => {
  const done: string[] = []
  note({ onBranch: () => done.push('branch'), onNewChat: () => done.push('new') })
  fireEvent.click(screen.getByRole('button', { name: 'Сделать ветку' }))
  fireEvent.click(screen.getByRole('button', { name: 'Новый чат' }))
  expect(done).toEqual(['branch', 'new'])
})

test('without a host for an action there is no button', () => {
  note()
  expect(screen.queryByRole('button', { name: 'Сделать ветку' })).toBeNull()
  expect(screen.queryByRole('button', { name: 'Новый чат' })).toBeNull()
  expect(screen.queryByRole('button', { name: 'Скрыть пояснение' })).toBeNull()
})

test('the note is closed with its ×', () => {
  let hidden = 0
  note({ onHide: () => hidden++ })
  fireEvent.click(screen.getByRole('button', { name: 'Скрыть пояснение' }))
  expect(hidden).toBe(1)
})

test('closed, it is one line that still says why and keeps both actions', () => {
  const done: string[] = []
  note({ hidden: true, onBranch: () => done.push('branch'), onNewChat: () => done.push('new') })
  expect(screen.queryByText('Чат начат в Claude Code')).toBeNull()
  expect(screen.getByText('Чат Claude Code: только просмотр')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Сделать ветку' }))
  fireEvent.click(screen.getByRole('button', { name: 'Новый чат' }))
  expect(done).toEqual(['branch', 'new'])
})

test('a branch on its way: the button waits and takes no second press', () => {
  let made = 0
  note({ branching: true, onBranch: () => made++ })
  const button = screen.getByRole('button', { name: 'Сделать ветку' })
  fireEvent.click(button)
  expect(made).toBe(0)
})

test('in the chat the note stands in place of the composer; the timeline is still branched from', () => {
  const branched: string[] = []
  render(
    wrap(
      <SessionScreen
        {...base}
        running={false}
        claudeChat={{ onBranch: () => {}, onNewChat: () => {} }}
        onBranchMessage={(id) => branched.push(id)}
        onRevertMessage={() => {}}
      />,
    ),
  )
  expect(screen.getByText('Чат начат в Claude Code')).toBeTruthy()
  expect(screen.queryByLabelText('Отправить')).toBeNull()
  expect(screen.queryByPlaceholderText(/./)).toBeNull()
  // Under a message: a branch from it, and no rewind — the chat is not this app's to change.
  expect(screen.queryAllByLabelText('Ответвить отсюда').length).toBeGreaterThan(0)
  expect(screen.queryByLabelText('Откатить сюда')).toBeNull()
})

test('Claude Code at work: the chat shows the working line, and nothing to stop it with', () => {
  render(
    wrap(
      <SessionScreen
        {...base}
        running
        working={{ since: Date.now() - 42_000 }}
        items={[
          { kind: 'user', id: 'u', text: 'Почини сборку', when: '13:34' },
          { kind: 'activity', id: 'u:activity', state: 'running', line: 'Работает', rows: [] },
        ]}
        claudeChat={{ onBranch: () => {}, onNewChat: () => {} }}
      />,
    ),
  )
  expect(screen.getByText('0:42')).toBeTruthy()
  expect(screen.queryByLabelText('Остановить')).toBeNull()
})
