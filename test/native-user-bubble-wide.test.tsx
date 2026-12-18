// @vitest-environment jsdom
// #1153: a person's bubble sized to its content, holding a block that scrolls sideways (code, a
// table), was laid out on iOS far taller than its words — an empty tail down to the composer that
// hid the agent's work. Such a bubble is as wide as a bubble gets; a bubble of words keeps fitting
// its words.
import { afterEach, expect, test } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { ICON_NAMES, NativeProvider, type IconSet } from '../src/native/index.ts'
import { UserTurn } from '../src/native/screens/buffcode/index.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet

const bubble = (text: string): CSSStyleDeclaration => {
  render(
    <NativeProvider icons={icons} locale="ru">
      <UserTurn text={text} when="только что" />
    </NativeProvider>,
  )
  return screen.getByTestId('user-bubble').style
}

test('a bubble with a code block is as wide as a bubble gets', () => {
  const style = bubble('Сделай так:\n\n```\nПеренеси из оригинальной аналитики всё\n```\n\nи всё.')
  expect(style.width).toBe('88%')
})

test('a bubble with a table is as wide as a bubble gets', () => {
  expect(bubble('| a | b |\n|---|---|\n| 1 | 2 |').width).toBe('88%')
})

test('a bubble of words fits its words', () => {
  const style = bubble('Просто **слова** и список:\n\n- раз\n- два')
  expect(style.width).toBe('')
  expect(style.maxWidth).toBe('88%')
})
