// @vitest-environment jsdom
// A mode menu closes when a press lands anywhere else (#1089): the message field, the other
// mode's icon, the screen above — and that press still does its own job. A press inside it stays.
import { afterEach, expect, test } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ICON_NAMES, NativeProvider, type IconSet } from '../src/native/index.ts'
import { ChatComposer } from '../src/native/screens/buffcode/chat-composer.tsx'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet

function composer() {
  render(
    <NativeProvider icons={icons} locale="ru">
      <p>Экран над композером</p>
      <ChatComposer
        choice={{
          mode: 'ask',
          onMode: () => {},
          work: 'work',
          works: ['work', 'plan'],
          onWork: () => {},
        }}
        opened
      />
    </NativeProvider>,
  )
}

/** A press the way a finger or a mouse gives it: it starts, then it is a click. */
function press(el: Element) {
  fireEvent.pointerDown(el)
  fireEvent.click(el)
}

const workButton = () => screen.getByRole('button', { name: /^Режим работы/ })
const permissionButton = () => screen.getByRole('button', { name: /^Режим разрешений/ })

test('a press in the message field closes the open menu', () => {
  composer()
  press(workButton())
  expect(screen.getByRole('menu')).toBeTruthy()
  press(screen.getByLabelText('Напишите агенту…'))
  expect(screen.queryByRole('menu')).toBeNull()
})

test('a press on the screen above closes it too', () => {
  composer()
  press(permissionButton())
  press(screen.getByText('Экран над композером'))
  expect(screen.queryByRole('menu')).toBeNull()
})

test('the other mode opens in its place: one menu at a time', () => {
  composer()
  press(workButton())
  press(permissionButton())
  expect(screen.getAllByRole('menu')).toHaveLength(1)
  expect(screen.getByRole('menu').textContent).toContain('Режим разрешений')
})

test('a press inside the menu keeps it open; its own icon closes it', () => {
  composer()
  press(workButton())
  press(screen.getByRole('menu').firstElementChild as Element)
  expect(screen.getByRole('menu')).toBeTruthy()
  press(workButton())
  expect(screen.queryByRole('menu')).toBeNull()
})
