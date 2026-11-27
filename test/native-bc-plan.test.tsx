// @vitest-environment jsdom
// A plan on the phone (#972, R2-13): the plan is a card in the chat, and its approval is one
// clear press — or a remark on what to change.
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ICON_NAMES, NativeProvider, type IconSet } from '../src/native/index.ts'
import { PlanDock } from '../src/native/screens/buffcode/index.ts'
import { TimelinePart } from '../src/native/screens/buffcode/timeline-parts.tsx'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet

const wrap = (node: React.ReactNode) => (
  <NativeProvider icons={icons} locale="ru">
    {node}
  </NativeProvider>
)

test('the plan is a card of its own, under its caption', () => {
  render(
    wrap(<TimelinePart item={{ kind: 'plan', id: 'p', markdown: '1. Прочитать\n2. Исправить' }} />),
  )
  expect(screen.getByText('План')).toBeTruthy()
  expect(screen.getByTestId('prose-flow').textContent).toContain('Исправить')
})

test('«Утвердить и начать» answers the engine’s form with its «approve»', () => {
  const onReply = vi.fn()
  render(wrap(<PlanDock onReply={onReply} />))
  fireEvent.click(screen.getByRole('button', { name: 'Утвердить и начать' }))
  expect(onReply).toHaveBeenCalledWith(['approve'])
})

test('«Доработать» needs a remark and sends it as the answer', () => {
  const onReply = vi.fn()
  render(wrap(<PlanDock onReply={onReply} />))
  const revise = screen.getByRole('button', { name: 'Доработать' })
  expect(revise.getAttribute('aria-disabled')).toBe('true')
  fireEvent.change(screen.getByLabelText('Что изменить в плане'), {
    target: { value: 'Сначала тесты' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Доработать' }))
  expect(onReply).toHaveBeenCalledWith(['Сначала тесты'])
})
