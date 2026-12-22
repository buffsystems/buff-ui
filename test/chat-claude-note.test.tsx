// @vitest-environment jsdom
// autonomous-dev/cloud-front#1198: the web's note in place of the composer of a chat started in
// Claude Code — the same words as the phone's, a branch and a new chat, closed into one line.
import { afterEach, expect, test } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ClaudeChatNote, LocaleProvider } from '../src/react/index.ts'
import { chatWords } from '../src/shared/chat/index.ts'

afterEach(cleanup)

test('says where the chat continues, in the words the phone uses', () => {
  render(<ClaudeChatNote />)
  const ru = chatWords('ru')
  expect(screen.getByText(ru('claude.chatTitle'))).toBeTruthy()
  expect(screen.getByText(/Продолжить его можно только в Claude Code/)).toBeTruthy()
  expect(ru('claude.chatText')).toMatch(/только в Claude Code/)
})

test('English by the locale', () => {
  render(
    <LocaleProvider locale="en">
      <ClaudeChatNote />
    </LocaleProvider>,
  )
  expect(screen.getByText('This chat was started in Claude Code')).toBeTruthy()
})

test('a branch, a new chat and the close are its actions; none without a host', () => {
  const done: string[] = []
  const { rerender } = render(
    <ClaudeChatNote
      onBranch={() => done.push('branch')}
      onNewChat={() => done.push('new')}
      onHide={() => done.push('hide')}
    />,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Сделать ветку' }))
  fireEvent.click(screen.getByRole('button', { name: 'Новый чат' }))
  fireEvent.click(screen.getByRole('button', { name: 'Скрыть пояснение' }))
  expect(done).toEqual(['branch', 'new', 'hide'])
  rerender(<ClaudeChatNote />)
  expect(screen.queryAllByRole('button')).toEqual([])
})

test('closed: one line with the same two actions', () => {
  const done: string[] = []
  render(
    <ClaudeChatNote
      hidden
      onBranch={() => done.push('branch')}
      onNewChat={() => done.push('new')}
    />,
  )
  expect(screen.queryByText('Чат начат в Claude Code')).toBeNull()
  expect(screen.getByText('Чат Claude Code: только просмотр')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Сделать ветку' }))
  fireEvent.click(screen.getByRole('button', { name: 'Новый чат' }))
  expect(done).toEqual(['branch', 'new'])
})

test('a branch on its way takes no second press', () => {
  let made = 0
  render(<ClaudeChatNote branching onBranch={() => made++} />)
  fireEvent.click(screen.getByRole('button', { name: /Сделать ветку/ }))
  expect(made).toBe(0)
})
