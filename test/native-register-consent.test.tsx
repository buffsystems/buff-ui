// @vitest-environment jsdom
// The consent to the transfer abroad (#964): its own checkbox on the phone's registration, and the
// button waits for it as it waits for the agreement.
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ICON_NAMES, NativeProvider, RegisterScreen, type IconSet } from '../src/native/index.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet

const screenWith = (abroad: boolean, onAbroad = vi.fn(), onSubmit = vi.fn()) =>
  render(
    <NativeProvider icons={icons} locale="ru">
      <RegisterScreen
        email="ivan@example.com"
        login="ivan"
        password="correct horse"
        accepted
        abroad={abroad}
        onAbroad={onAbroad}
        onSubmit={onSubmit}
      />
    </NativeProvider>,
  )

test('the consent is a box of its own; without it the account is not created', () => {
  const onAbroad = vi.fn()
  const onSubmit = vi.fn()
  screenWith(false, onAbroad, onSubmit)
  const box = screen.getByRole('checkbox', { name: /за пределами России/ })
  fireEvent.click(screen.getByRole('button', { name: 'Зарегистрироваться' }))
  expect(onSubmit).not.toHaveBeenCalled()
  fireEvent.click(box)
  expect(onAbroad).toHaveBeenCalledWith(true)
})

test('with both boxes ticked the account is created', () => {
  const onSubmit = vi.fn()
  screenWith(true, vi.fn(), onSubmit)
  fireEvent.click(screen.getByRole('button', { name: 'Зарегистрироваться' }))
  expect(onSubmit).toHaveBeenCalledOnce()
})

// #972 (FL-07): the button says what is missing instead of standing disabled.
test('a press with fields missing names them and creates nothing', () => {
  const onSubmit = vi.fn()
  render(
    <NativeProvider icons={icons} locale="ru">
      <RegisterScreen
        email="ivan"
        login=""
        password="short"
        accepted={false}
        abroad={false}
        onSubmit={onSubmit}
      />
    </NativeProvider>,
  )
  expect(screen.queryByText('Придумайте логин')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Зарегистрироваться' }))
  expect(onSubmit).not.toHaveBeenCalled()
  expect(screen.getByText(/Укажите почту/)).toBeTruthy()
  expect(screen.getByText('Придумайте логин')).toBeTruthy()
  expect(screen.getByText('Для регистрации нужны оба согласия')).toBeTruthy()
})

test('the agreement is one line with its documents as links inside', () => {
  const onTerms = vi.fn()
  const onPrivacy = vi.fn()
  render(
    <NativeProvider icons={icons} locale="ru">
      <RegisterScreen
        email=""
        login=""
        password=""
        accepted={false}
        abroad={false}
        onTerms={onTerms}
        onPrivacy={onPrivacy}
      />
    </NativeProvider>,
  )
  fireEvent.click(screen.getByRole('link', { name: 'пользовательское соглашение' }))
  fireEvent.click(screen.getByRole('link', { name: 'политику обработки данных' }))
  expect(onTerms).toHaveBeenCalledOnce()
  expect(onPrivacy).toHaveBeenCalledOnce()
  expect(screen.getByRole('button', { name: 'Показать пароль' })).toBeTruthy()
})

// #994: the phone and the web register by e-mail and password — the service makes the login up.
test('without a login the form has no login field and creates the account', () => {
  const onSubmit = vi.fn()
  render(
    <NativeProvider icons={icons} locale="ru">
      <RegisterScreen
        email="ivan@example.com"
        password="correct horse"
        accepted
        abroad
        onSubmit={onSubmit}
      />
    </NativeProvider>,
  )
  expect(screen.queryByLabelText('Логин')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Зарегистрироваться' }))
  expect(onSubmit).toHaveBeenCalledOnce()
})
