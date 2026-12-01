// @vitest-environment jsdom
// #1027, #1023: on iOS the selectable text of an answer is a read-only text field (#947). A field
// whose text grew after it was drawn kept its first height: the chat ended above its real end and
// the next message lay over the answer. A text still being written is plain text; the field is
// drawn once the text is whole, and drawn anew when the text changes after that.
import { afterEach, expect, test } from 'vitest'
import { Platform } from 'react-native'
import { cleanup, render, screen } from '@testing-library/react'
import { ICON_NAMES, NativeProvider, Prose, type IconSet } from '../src/native/index.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet

const onIos = (run: () => void): void => {
  const was = Platform.OS
  Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true })
  try {
    run()
  } finally {
    Object.defineProperty(Platform, 'OS', { value: was, configurable: true })
  }
}

const prose = (markdown: string, streaming: boolean) => (
  <NativeProvider icons={icons} locale="ru">
    <Prose markdown={markdown} streaming={streaming} />
  </NativeProvider>
)

test('an answer being written is plain text; the whole answer is the selectable field', () => {
  onIos(() => {
    const view = render(prose('Первая строка', true))
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(screen.getByTestId('prose-flow').textContent).toContain('Первая строка')
    view.rerender(prose('Первая строка\n\nВторая строка', false))
    expect(screen.getByRole('textbox')).toBeTruthy()
  })
})

test('a whole text that changes is a new field, measured anew', () => {
  onIos(() => {
    const view = render(prose('Начало ответа', false))
    const first = screen.getByRole('textbox')
    view.rerender(prose('Начало ответа и его продолжение', false))
    const next = screen.getByRole('textbox')
    expect(next).not.toBe(first)
  })
})
