// @vitest-environment jsdom
// A row whose second line goes away (#1055): the press is a new element, so a phone's screen
// reader does not keep the old value — «Установки: 1, Установок нет» on Android.
import { afterEach, expect, test } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { ICON_NAMES, NativeProvider, Row, type IconSet } from '../src/native/index.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet

function row(installs: number) {
  return (
    <NativeProvider icons={icons} locale="ru">
      <Row
        title="Установки"
        subtitle={installs ? undefined : 'Установок нет'}
        label={installs ? `Установки: ${installs}` : undefined}
        onPress={() => {}}
      />
    </NativeProvider>
  )
}

test('the value leaves with the second line, on a new element', () => {
  const view = render(row(0))
  const before = screen.getByRole('button', { name: 'Установки' })
  expect(before.getAttribute('aria-valuetext')).toBe('Установок нет')
  view.rerender(row(1))
  const after = screen.getByRole('button', { name: 'Установки: 1' })
  expect(after.getAttribute('aria-valuetext')).toBeNull()
  expect(after).not.toBe(before)
})
