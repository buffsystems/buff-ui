// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { LocaleProvider, SignInOffer } from '../src/react/index.ts'

afterEach(cleanup)

test('the offer signs in, leads to an own provider and closes — and takes no focus', () => {
  const calls = { onSignIn: vi.fn(), onOwnProvider: vi.fn(), onClose: vi.fn() }
  render(
    <LocaleProvider locale="ru">
      <SignInOffer {...calls} />
    </LocaleProvider>,
  )
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(document.activeElement).toBe(document.body)
  fireEvent.click(screen.getByRole('button', { name: 'Войти' }))
  fireEvent.click(screen.getByRole('button', { name: 'Подключить свой провайдер' }))
  fireEvent.click(screen.getByRole('button', { name: 'Скрыть предложение' }))
  for (const call of Object.values(calls)) expect(call).toHaveBeenCalledTimes(1)
})

test('it names the site in both languages', () => {
  for (const locale of ['ru', 'en'] as const) {
    render(
      <LocaleProvider locale={locale}>
        <SignInOffer onSignIn={() => {}} onOwnProvider={() => {}} onClose={() => {}} />
      </LocaleProvider>,
    )
    expect(screen.getByText(/code\.buff\.systems/)).toBeTruthy()
    cleanup()
  }
})
