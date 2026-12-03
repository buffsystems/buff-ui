// @vitest-environment jsdom
// #1076: the work line's name is its visible text (WCAG 2.5.3 «label in name»): no aria-label of
// its own, the pieces kept apart for a screen reader by unseen « · ».
import { cleanup, render, screen } from '@testing-library/react'
import { ListChecks } from 'lucide-react'
import { afterEach, expect, test } from 'vitest'
import { ActivitySummary } from '../src/react/index.ts'

afterEach(cleanup)

test('the line is named by what it shows, its pieces apart', () => {
  render(
    <ActivitySummary
      state="done"
      icon={ListChecks}
      label="Работал 23 с"
      badges={['2 шага', '2 действия']}
      kinds="Навыки, Картинки"
      onOpenChange={() => {}}
    />,
  )
  const line = screen.getByRole('button', {
    name: 'Работал 23 с · 2 шага · 2 действия · Навыки, Картинки',
  })
  expect(line.hasAttribute('aria-label')).toBe(false)
  // What the eye sees is in the name, in its order (voice control: «нажми „2 шага“»).
  for (const piece of ['Работал 23 с', '2 шага', '2 действия', 'Навыки, Картинки'])
    expect(line.textContent).toContain(piece)
})

test('a running line says what the light shows, then its pieces', () => {
  render(
    <ActivitySummary
      state="running"
      icon={ListChecks}
      label="Читает файлы"
      said="Работает"
      badges={['1 шаг']}
      onOpenChange={() => {}}
    />,
  )
  expect(screen.getByRole('button', { name: 'Работает: Читает файлы · 1 шаг' })).toBeTruthy()
})
