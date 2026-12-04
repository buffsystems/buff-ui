// @vitest-environment jsdom
// The agent's questions (#1093): answered, the card is open with each pick; waiting or skipped,
// folded. A card seen while it waited opens once the answer comes — unless the person chose.
import { afterEach, expect, test } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AskedCard, type AskedRow } from '../src/react/index.ts'

afterEach(cleanup)

const rows: AskedRow[] = [
  { header: 'Стек', question: 'На чём писать?', answer: ['Go'] },
  { header: 'Канал', question: 'Куда слать?', answer: ['Почта и пуш'], own: true },
]
const card = (status: 'waiting' | 'answered' | 'dismissed', list = rows) => (
  <AskedCard
    title="Агент спросил"
    status={status}
    statusLabel={status}
    rows={list}
    none="Без ответа"
    own="свой ответ"
  />
)

test('answered: open, each question with its pick and the own-answer mark', () => {
  render(card('answered'))
  expect(screen.getByRole('button', { name: /Агент спросил/ }).getAttribute('aria-expanded')).toBe(
    'true',
  )
  expect(screen.getByText('Go')).toBeTruthy()
  expect(screen.getByText(/свой ответ/)).toBeTruthy()
})

test('skipped: folded; opened, each question says it has no answer', async () => {
  const empty = rows.map((row) => ({ ...row, answer: [] }))
  render(card('dismissed', empty))
  expect(screen.queryByText('На чём писать?')).toBeNull()
  await userEvent.click(screen.getByRole('button', { name: /Агент спросил/ }))
  expect(screen.getAllByText('Без ответа')).toHaveLength(2)
})

test('a card seen waiting opens when the answer comes', () => {
  const view = render(
    card(
      'waiting',
      rows.map((row) => ({ ...row, answer: [] })),
    ),
  )
  expect(screen.queryByText('На чём писать?')).toBeNull()
  view.rerender(card('answered'))
  expect(screen.getByText('Go')).toBeTruthy()
})

test('folded by the person, it stays folded', async () => {
  const view = render(card('answered'))
  await userEvent.click(screen.getByRole('button', { name: /Агент спросил/ }))
  view.rerender(card('answered'))
  expect(screen.queryByText('Go')).toBeNull()
})
