// @vitest-environment jsdom
// The to-do card (#1043): one look in every client, after the phone's — «Дела · 2 из 6 · the
// current item» on its line, done / in work / waiting by the phone's marks, and it folds.
import { afterEach, expect, test } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TodoCard, type TodoEntry } from '../src/react/index.ts'

afterEach(cleanup)

const items: TodoEntry[] = [
  { content: 'Собрать факты', status: 'completed' },
  { content: 'Подготовить драфт', status: 'in_progress' },
  { content: 'Сделать схемы', status: 'pending' },
]
const labels = { pending: 'ожидает', in_progress: 'в работе', completed: 'сделано' } as const
const card = (more: { defaultOpen?: boolean } = {}) =>
  render(
    <TodoCard
      title="Дела"
      progress="1 из 3"
      current="Подготовить драфт"
      items={items}
      statusLabels={labels}
      {...more}
    />,
  )

test('its line is the title, the progress and the current item; open at first', () => {
  card()
  const toggle = screen.getByRole('button', { expanded: true })
  expect(toggle.textContent).toBe('Дела · 1 из 3 · Подготовить драфт')
  expect(screen.getAllByRole('listitem')).toHaveLength(3)
})

test('the marks are the phone’s: a ticked circle, a play sign, a clock', () => {
  const { container } = card()
  const mark = (status: string) =>
    container.querySelector(`.ui-todo__item--${status} svg`)?.getAttribute('class') ?? ''
  expect(mark('completed')).toContain('lucide-circle-check')
  expect(mark('in_progress')).toContain('lucide-play')
  expect(mark('pending')).toContain('lucide-clock')
  expect(screen.getByText('Собрать факты').textContent).toContain('сделано')
})

test('a click folds it to its line and opens it again', async () => {
  card()
  const toggle = screen.getByRole('button')
  await userEvent.click(toggle)
  expect(toggle.getAttribute('aria-expanded')).toBe('false')
  expect(screen.queryByRole('list')).toBeNull()
  await userEvent.click(toggle)
  expect(screen.getAllByRole('listitem')).toHaveLength(3)
})

test('it may start folded — the strip over the box', () => {
  card({ defaultOpen: false })
  expect(screen.getByRole('button').getAttribute('aria-expanded')).toBe('false')
  expect(screen.queryByRole('list')).toBeNull()
})
