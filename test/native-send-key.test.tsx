// @vitest-environment jsdom
// #964, the web build of the app: in a browser with a keyboard Enter sends what is typed in a
// composer and Shift+Enter breaks the line; a touch keyboard keeps Enter for the line.
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { ICON_NAMES, NativeProvider, type IconSet } from '../src/native/index.ts'
import { Composer } from '../src/native/screens/buffcode/index.ts'
import { enterSends, isSendKey } from '../src/native/send-key.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const wrap = (children: ReactNode) => (
  <NativeProvider icons={icons} locale="ru">
    {children}
  </NativeProvider>
)

test('a plain Enter sends; with a modifier, or confirming an input method’s word, it does not', () => {
  expect(isSendKey({ key: 'Enter' })).toBe(true)
  expect(isSendKey({ key: 'Enter', shiftKey: true })).toBe(false)
  expect(isSendKey({ key: 'Enter', ctrlKey: true })).toBe(false)
  expect(isSendKey({ key: 'Enter', altKey: true })).toBe(false)
  expect(isSendKey({ key: 'Enter', metaKey: true })).toBe(false)
  expect(isSendKey({ key: 'Enter', isComposing: true })).toBe(false)
  expect(isSendKey({ key: 'Enter', keyCode: 229 })).toBe(false)
  expect(isSendKey({ key: 'a' })).toBe(false)
})

test('Enter sends only in a browser with a keyboard — a touch keyboard keeps it for the line', () => {
  expect(enterSends('web', false)).toBe(true)
  expect(enterSends('web', true)).toBe(false)
  expect(enterSends('ios', false)).toBe(false)
  expect(enterSends('android', false)).toBe(false)
})

test('the composer sends on Enter and breaks the line on Shift+Enter', () => {
  const onSend = vi.fn()
  render(wrap(<Composer value="привет" onSend={onSend} />))
  const field = screen.getByLabelText('Напишите агенту…')
  // Not prevented: the browser breaks the line itself.
  expect(fireEvent.keyDown(field, { key: 'Enter', shiftKey: true })).toBe(true)
  expect(onSend).not.toHaveBeenCalled()
  expect(fireEvent.keyDown(field, { key: 'Enter' })).toBe(false)
  expect(onSend).toHaveBeenCalledTimes(1)
})

test('Enter with nothing to send does nothing — not even a line break', () => {
  const onSend = vi.fn()
  render(wrap(<Composer value="   " onSend={onSend} />))
  expect(fireEvent.keyDown(screen.getByLabelText('Напишите агенту…'), { key: 'Enter' })).toBe(false)
  expect(onSend).not.toHaveBeenCalled()
})
