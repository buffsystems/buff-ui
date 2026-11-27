// @vitest-environment jsdom
// The account's devices on the phone (#972: R13-01, L-03): the list, one signed out after a
// confirmation, all of them at once — this one too.
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import {
  DevicesScreen,
  ICON_NAMES,
  NativeProvider,
  type DeviceRow,
  type IconSet,
} from '../src/native/index.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet

const row = (id: string, more: Partial<DeviceRow> = {}): DeviceRow => ({
  id,
  name: id,
  buffcode: false,
  lastSeen: 'Последняя активность: вчера',
  since: 'Вход: 12 ноября',
  mine: false,
  ...more,
})

const show = (props: Partial<Parameters<typeof DevicesScreen>[0]>) =>
  render(
    <NativeProvider icons={icons} locale="ru">
      <DevicesScreen devices={[]} {...props} />
    </NativeProvider>,
  )

test('each device is named, this one is marked; a sign-out asks first', () => {
  const onSignOut = vi.fn()
  const devices = [
    row('Pixel 8', { mine: true }),
    row('', { id: 'b' }),
    row('MacBook', { buffcode: true }),
  ]
  show({ devices, onSignOut })
  expect(screen.getByText((text) => text.startsWith('Это устройство '))).toBeTruthy()
  expect(screen.getByText('Устройство без названия')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Выйти на устройстве «MacBook»' }))
  expect(onSignOut).not.toHaveBeenCalled()
  expect(screen.getByText('Выйти на устройстве «MacBook»?')).toBeTruthy()
  fireEvent.click(screen.getAllByRole('button', { name: 'Выйти' }).at(-1)!)
  expect(onSignOut).toHaveBeenCalledWith(devices[2])
})

test('«Выйти на всех устройствах» says it takes this one too, and asks', () => {
  const onSignOutAll = vi.fn()
  show({ devices: [row('Pixel 8', { mine: true })], onSignOutAll })
  fireEvent.click(screen.getByRole('button', { name: 'Выйти на всех устройствах' }))
  expect(screen.getByText('Выйти на всех устройствах?')).toBeTruthy()
  expect(screen.getByText(/и здесь тоже/)).toBeTruthy()
  expect(onSignOutAll).not.toHaveBeenCalled()
  fireEvent.click(screen.getAllByRole('button', { name: 'Выйти на всех устройствах' }).at(-1)!)
  expect(onSignOutAll).toHaveBeenCalledTimes(1)
})

test('a list that could not be read says so and offers to try again', () => {
  const onRetry = vi.fn()
  show({ failed: true, onRetry })
  expect(screen.getByText('Не удалось загрузить устройства')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Повторить' }))
  expect(onRetry).toHaveBeenCalledTimes(1)
  expect(screen.queryByRole('button', { name: 'Выйти на всех устройствах' })).toBeNull()
})
