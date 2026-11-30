// @vitest-environment jsdom
// #1009: the notifications left the drawer for a bell in the top bar — on the bars with a menu,
// wherever the app has set it.
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import {
  BellProvider,
  ICON_NAMES,
  NativeProvider,
  TopBarBell,
  bellCount,
  type IconSet,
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

test('the bell says how many are unread and opens the notifications', () => {
  const onPress = vi.fn()
  render(wrap(<BellProvider value={{ unread: 85, onPress }}>{<TopBarBell />}</BellProvider>))
  fireEvent.click(screen.getByRole('button', { name: 'Уведомления, непрочитанных: 85' }))
  expect(onPress).toHaveBeenCalledOnce()
  expect(screen.getByText('85')).toBeTruthy()
})

test('nothing unread: a plain bell; no bell where the app has set none', () => {
  render(wrap(<BellProvider value={{ unread: 0, onPress() {} }}>{<TopBarBell />}</BellProvider>))
  expect(screen.getByRole('button', { name: 'Уведомления' })).toBeTruthy()
  cleanup()
  render(wrap(<TopBarBell />))
  expect(screen.queryByRole('button')).toBeNull()
})

test('a long count is cut to «99+»', () => {
  expect(bellCount(7)).toBe('7')
  expect(bellCount(99)).toBe('99')
  expect(bellCount(120)).toBe('99+')
})
