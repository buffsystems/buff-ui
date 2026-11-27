// @vitest-environment jsdom
// A forgotten password and a code that did not come (#972: FL-05, FL-06).
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import {
  CodeScreen,
  ForgotScreen,
  ICON_NAMES,
  NativeProvider,
  SignInScreen,
  type IconSet,
} from '../src/native/index.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const wrap = (node: React.ReactNode) =>
  render(
    <NativeProvider icons={icons} locale="ru">
      {node}
    </NativeProvider>,
  )

test('the sign-in offers «Забыли пароль?»; the recovery asks for the login and sends a code', () => {
  const onForgot = vi.fn()
  wrap(<SignInScreen login="" password="" onForgot={onForgot} />)
  fireEvent.click(screen.getByRole('button', { name: 'Забыли пароль?' }))
  expect(onForgot).toHaveBeenCalledTimes(1)
  cleanup()
  const onSubmit = vi.fn()
  wrap(<ForgotScreen login="anna" onSubmit={onSubmit} />)
  fireEvent.click(screen.getByRole('button', { name: 'Отправить код' }))
  expect(onSubmit).toHaveBeenCalledTimes(1)
})

test('a recovery sets the new password with the code: both are needed', () => {
  const onSubmit = vi.fn()
  const { rerender } = wrap(<CodeScreen code="123456" newPassword="" onSubmit={onSubmit} />)
  expect(screen.getByRole('button', { name: 'Задать пароль' }).getAttribute('aria-disabled')).toBe(
    'true',
  )
  rerender(
    <NativeProvider icons={icons} locale="ru">
      <CodeScreen code="123456" newPassword="new-secret" onSubmit={onSubmit} />
    </NativeProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Задать пароль' }))
  expect(onSubmit).toHaveBeenCalledTimes(1)
})

test('the code is sent again from its screen, once the wait is over', () => {
  const onResend = vi.fn()
  const { rerender } = wrap(<CodeScreen code="" onResend={onResend} resendIn={29} />)
  const waiting = screen.getByRole('button', { name: 'Отправить ещё раз через 0:29' })
  expect(waiting.getAttribute('aria-disabled')).toBe('true')
  rerender(
    <NativeProvider icons={icons} locale="ru">
      <CodeScreen code="" onResend={onResend} />
    </NativeProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Отправить код ещё раз' }))
  expect(onResend).toHaveBeenCalledTimes(1)
})
