// @vitest-environment jsdom
// #1195: pairing by link and code on an iPhone — the code's field takes a touch.
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { EnterCodeScreen, ICON_NAMES, NativeProvider, type IconSet } from '../src/native/index.ts'
import { codeFieldCloak } from '../src/native/Pairing.tsx'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const wrap = (children: ReactNode) => (
  <NativeProvider icons={icons} locale="ru">
    {children}
  </NativeProvider>
)

test("the field over the code's cells is out of sight the way each system lets it be touched", () => {
  // iOS skips a view with no opacity: the field stays, its text is transparent.
  expect(codeFieldCloak('ios')).toEqual({ color: 'transparent' })
  // Android draws a transparent text colour in black over the cells.
  expect(codeFieldCloak('android')).toEqual({ opacity: 0 })
  expect(codeFieldCloak('web')).toEqual({ opacity: 0 })
})

test('the code is typed into the field over the cells, found by its name', () => {
  const onChangeCode = vi.fn()
  render(wrap(<EnterCodeScreen link="https://buff.systems/pair/x" onChangeCode={onChangeCode} />))
  // The device checks find the field by this name to tap it as a finger does.
  const code = screen.getByTestId('pair-code')
  fireEvent.change(code, { target: { value: '8w6n 30g6' } })
  expect(onChangeCode).toHaveBeenCalledWith('8W6N30G6')
})
