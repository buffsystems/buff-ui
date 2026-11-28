// @vitest-environment jsdom
// #764 (Apple 5.1.1(v)): the account is deleted from the app — what goes, the paid days, the code.
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import {
  AccountScreen,
  CodeScreen,
  DeleteAccountScreen,
  ICON_NAMES,
  NativeProvider,
  type IconSet,
} from '../src/native/index.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const wrap = (children: ReactNode) => (
  <NativeProvider icons={icons} locale="ru">
    {children}
  </NativeProvider>
)

test('the account screen leads to the deletion', () => {
  const onDelete = vi.fn()
  render(wrap(<AccountScreen login="ivan" onDelete={onDelete} />))
  fireEvent.click(screen.getByRole('button', { name: 'Удалить аккаунт' }))
  expect(onDelete).toHaveBeenCalledOnce()
})

test('the deletion says what goes, warns of the paid days, sends the code', () => {
  const onSendCode = vi.fn()
  render(wrap(<DeleteAccountScreen until="28 декабря" onSendCode={onSendCode} />))
  expect(screen.getByText(/удалится сразу и навсегда/)).toBeTruthy()
  expect(screen.getByText(/компьютеры с Buff Code и их чаты останутся/)).toBeTruthy()
  expect(screen.getByText(/оплачена до 28 декабря/)).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Отправить код на почту' }))
  expect(onSendCode).toHaveBeenCalledOnce()
  cleanup()
  render(wrap(<DeleteAccountScreen />))
  expect(screen.queryByText(/оплачена/)).toBeNull()
})

test('the code step of a deletion has its own title and the red button', () => {
  const onSubmit = vi.fn()
  render(wrap(<CodeScreen code="123456" deleting onSubmit={onSubmit} />))
  expect(screen.getByText('Удаление аккаунта')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Удалить аккаунт' }))
  expect(onSubmit).toHaveBeenCalledOnce()
})
