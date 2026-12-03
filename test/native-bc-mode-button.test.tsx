// @vitest-environment jsdom
// The permission mode and the work mode in the opened composer (#760, #894, #1072): icons only;
// a press opens their menu, a pick reports the new mode.
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ICON_NAMES, NativeProvider, type IconSet } from '../src/native/index.ts'
import { ChatComposer } from '../src/native/screens/buffcode/chat-composer.tsx'
import { modeIcon } from '../src/native/screens/buffcode/composer-parts.tsx'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet

test('every mode has an icon of its own', () => {
  const all = [modeIcon('ask'), modeIcon('edit'), modeIcon('full'), modeIcon('custom')]
  expect(new Set(all).size).toBe(all.length)
})

test('the permission mode is an icon; its menu offers the modes and reports the pick', () => {
  const onModePick = vi.fn()
  render(
    <NativeProvider icons={icons} locale="ru">
      <ChatComposer choice={{ mode: 'full', onMode: onModePick }} opened />
    </NativeProvider>,
  )
  const button = screen.getByRole('button', { name: 'Режим разрешений: Полный доступ' })
  expect(button.querySelector(`[data-icon="${modeIcon('full')}"]`)).toBeTruthy()
  expect(screen.queryByRole('menu')).toBeNull()
  fireEvent.click(button)
  expect(screen.getByRole('menu')).toBeTruthy()
  fireEvent.click(screen.getByRole('menuitem', { name: /Спрашивать/ }))
  expect(onModePick).toHaveBeenCalledWith('ask')
  expect(screen.queryByRole('menu')).toBeNull()
})

test('no mode known (an old service): no button', () => {
  render(
    <NativeProvider icons={icons} locale="ru">
      <ChatComposer choice={{}} opened />
    </NativeProvider>,
  )
  expect(screen.queryByRole('button', { name: /Режим разрешений/ })).toBeNull()
  expect(screen.queryByRole('button', { name: /Режим работы/ })).toBeNull()
})

test('the work mode is an icon where the machine offers more than work; picks are reported', () => {
  const onWorkPick = vi.fn()
  render(
    <NativeProvider icons={icons} locale="en">
      <ChatComposer choice={{ work: 'plan', works: ['work', 'plan'], onWork: onWorkPick }} opened />
    </NativeProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Work mode: Plan' }))
  expect(screen.queryByRole('menuitem', { name: /Self-setup/ })).toBeNull()
  fireEvent.click(screen.getByRole('menuitem', { name: /^Work/ }))
  expect(onWorkPick).toHaveBeenCalledWith('work')
})

test('at rest the composer is one line: the modes wait for the box to open (#1072)', () => {
  render(
    <NativeProvider icons={icons} locale="ru">
      <ChatComposer choice={{ mode: 'edit' }} onAttach={() => {}} />
    </NativeProvider>,
  )
  expect(screen.queryByRole('button', { name: /Режим разрешений/ })).toBeNull()
  fireEvent.focus(screen.getByLabelText('Напишите агенту…'))
  expect(screen.getByRole('button', { name: /Режим разрешений/ })).toBeTruthy()
})
