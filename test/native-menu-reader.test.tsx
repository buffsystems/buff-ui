// @vitest-environment jsdom
// With TalkBack on, a mode menu is a sheet, not a view hung outside its button (#1283): Android
// gave the choices of the hung menu an upside-down place, and the reader could not press them.
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ICON_NAMES, NativeProvider, type IconSet } from '../src/native/index.ts'
import { MenuButton } from '../src/native/MenuButton.tsx'

vi.mock('../src/native/theme.tsx', async (original) => ({
  ...(await original<typeof import('../src/native/theme.tsx')>()),
  useAndroidReader: () => true,
}))

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet

/** A press the way a finger gives it: it starts, then it is a click. */
function press(el: Element) {
  fireEvent.pointerDown(el)
  fireEvent.click(el)
}

function menu(onPick: (id: string) => void) {
  render(
    <NativeProvider icons={icons} locale="ru">
      <MenuButton
        label="Режим работы"
        value="work"
        choices={[
          { id: 'work', icon: 'play', title: 'Работа' },
          { id: 'plan', icon: 'map', title: 'План', hint: 'Только читает' },
        ]}
        onPick={onPick}
      />
    </NativeProvider>,
  )
  press(screen.getByRole('button', { name: /^Режим работы/ }))
}

test('the choices come in a sheet and a press picks one', () => {
  const pick = vi.fn()
  menu(pick)
  expect(screen.getByRole('heading', { name: 'Режим работы' })).toBeTruthy()
  press(screen.getByRole('menuitem', { name: /План/ }))
  expect(pick.mock.calls).toEqual([['plan']])
  expect(screen.queryByRole('menu')).toBeNull()
})

test('the sheet closes by its own button and picks nothing', () => {
  const pick = vi.fn()
  menu(pick)
  press(screen.getByRole('button', { name: 'Закрыть' }))
  expect(screen.queryByRole('menu')).toBeNull()
  expect(pick).not.toHaveBeenCalled()
})
