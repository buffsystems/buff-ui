// @vitest-environment jsdom
// #1234: while something is held over a chat the phone says what a drop does, in the web chat's words.
import { afterEach, expect, test } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { DropOverlay, ICON_NAMES, NativeProvider, type IconSet } from '../src/native/index.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet

test.each([
  ['ru', 'Отпустите, чтобы прикрепить'],
  ['en', 'Drop to attach'],
] as const)('the overlay says what a drop does (%s)', (locale, words) => {
  render(
    <NativeProvider icons={icons} locale={locale}>
      <DropOverlay />
    </NativeProvider>,
  )
  expect(screen.getByText(words)).toBeTruthy()
})
