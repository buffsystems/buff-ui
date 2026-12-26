// @vitest-environment jsdom
// #1282: getting a file onto the phone. «Save» stands in the viewer's head with its word; the rest
// is a menu with words — «Copy» took the text and was pressed for the file. While the rest of a big
// file comes, how much came is shown and nothing is pressed twice; a part cannot be handed on
// without the computer, and the viewer says so.
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps, ReactNode } from 'react'
import { FileViewer, ICON_NAMES, NativeProvider, type IconSet } from '../src/native/index.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const wrap = (children: ReactNode) => (
  <NativeProvider icons={icons} locale="ru">
    {children}
  </NativeProvider>
)
const viewer = (over: Partial<ComponentProps<typeof FileViewer>> = {}) =>
  wrap(<FileViewer path="work/Корпус DTN085.step" content="ISO-10303-21;" {...over} />)
const button = (name: string | RegExp) => screen.getByRole('button', { name })
const off = (el: HTMLElement) => el.getAttribute('aria-disabled') === 'true'

test('«Save» is a button with its word; the head names the file, not its folders', () => {
  const onSave = vi.fn()
  render(viewer({ onSave }))
  fireEvent.click(button('Сохранить'))
  expect(onSave).toHaveBeenCalledTimes(1)
  expect(screen.getByText('Корпус DTN085.step')).toBeTruthy()
})

test('the menu names what each action takes, and closes on a pick', () => {
  const onShare = vi.fn()
  const onCopy = vi.fn()
  const onAddToChat = vi.fn()
  render(viewer({ onShare, onCopy, onAddToChat }))
  expect(screen.queryByRole('menu')).toBeNull()
  for (const [name, act] of [
    ['Поделиться файлом', onShare],
    ['Скопировать текст', onCopy],
    ['Добавить в чат', onAddToChat],
  ] as const) {
    fireEvent.click(button('Ещё'))
    fireEvent.click(screen.getByRole('menuitem', { name }))
    expect(act).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('menu')).toBeNull()
  }
})

// Hung from the head over the file, the items were seen on Android and could not be pressed.
test('the menu is drawn by the view that spans the file, not inside its head', () => {
  render(viewer({ onShare: vi.fn() }))
  const more = button('Ещё')
  fireEvent.click(more)
  const head = more.parentElement!.parentElement!
  expect(head.contains(screen.getByRole('menu'))).toBe(false)
  expect(screen.getByRole('menu').parentElement).toBe(head.parentElement)
})

test('while the rest of the file comes: how much came, and nothing to press twice', () => {
  const onSave = vi.fn()
  const MB = 1024 * 1024
  render(viewer({ onSave, onShare: vi.fn(), fetching: { done: MB, total: 4 * MB } }))
  // The busy button spins beside the bar: the bar is the one with a value.
  const values = screen.getAllByRole('progressbar').map((el) => el.getAttribute('aria-valuenow'))
  expect(values).toContain('25')
  expect(screen.getByText('1 МБ из 4 МБ')).toBeTruthy()
  expect(off(button('Сохранить'))).toBe(true)
  expect(off(button('Ещё'))).toBe(true)
  fireEvent.click(button('Сохранить'))
  expect(onSave).not.toHaveBeenCalled()
})

test('a part without the computer cannot be handed on, and the viewer says why', () => {
  const acts = { onSave: vi.fn(), onShare: vi.fn(), onCopy: vi.fn() }
  const { rerender } = render(viewer({ ...acts, partial: true, disabled: true }))
  expect(screen.getByText(/Файл загружен не целиком/)).toBeTruthy()
  expect(off(button('Сохранить'))).toBe(true)
  fireEvent.click(button('Ещё'))
  expect(off(screen.getByRole('menuitem', { name: 'Поделиться файлом' }))).toBe(true)
  // The whole file is here: it is saved with no connection too.
  rerender(viewer({ ...acts, disabled: true }))
  expect(screen.queryByText(/Файл загружен не целиком/)).toBeNull()
  expect(off(button('Сохранить'))).toBe(false)
  // The connection is back: the rest can come.
  rerender(viewer({ ...acts, partial: true }))
  expect(off(button('Сохранить'))).toBe(false)
})

test('a file on its way or not found has nothing to save', () => {
  const { rerender } = render(viewer({ onSave: vi.fn(), onShare: vi.fn(), loading: true }))
  expect(screen.queryByRole('button', { name: 'Сохранить' })).toBeNull()
  rerender(viewer({ onSave: vi.fn(), onShare: vi.fn(), notFound: true }))
  expect(screen.queryByRole('button', { name: 'Сохранить' })).toBeNull()
})
