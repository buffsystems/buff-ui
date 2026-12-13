// @vitest-environment jsdom
// #1134: a sent message clears the box, and iOS keeps a grown box as tall as the text it held —
// an empty box is one line, the same as a box just focused.
import { afterEach, expect, test } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { Composer, ICON_NAMES, NativeProvider, type IconSet } from '../src/native/index.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const wrap = (children: ReactNode) => (
  <NativeProvider icons={icons} locale="ru">
    {children}
  </NativeProvider>
)
const box = () => screen.getByLabelText('Напишите агенту…') as HTMLTextAreaElement

test('the box sent and emptied is one line again, the keyboard still up', () => {
  const { rerender } = render(wrap(<Composer value={'строка\n'.repeat(8)} />))
  fireEvent.focus(box())
  expect(box().style.height).toBe('')
  rerender(wrap(<Composer value="" />))
  expect(box().style.height).toBe('44px')
})

test('an empty box at rest is its line', () => {
  render(wrap(<Composer value="" />))
  expect(box().style.height).toBe('36px')
})
