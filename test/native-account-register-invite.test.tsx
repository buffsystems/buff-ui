// @vitest-environment jsdom
// #976: the registration carries a friend's invitation — the app puts it under the password.
import { afterEach, expect, test } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import {
  ICON_NAMES,
  NativeProvider,
  RegisterScreen,
  Text,
  type IconSet,
} from '../src/native/index.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet

test('the invitation the app gives stands in the registration form', () => {
  render(
    <NativeProvider icons={icons} locale="ru">
      <RegisterScreen
        email=""
        password=""
        accepted={false}
        abroad={false}
        invite={<Text>Вас приглашает Иван Петров</Text>}
      />
    </NativeProvider>,
  )
  expect(screen.getByText('Вас приглашает Иван Петров')).toBeTruthy()
})
