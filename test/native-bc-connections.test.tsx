// @vitest-environment jsdom
// The person's connections on the phone (#972: CO-04, R13-07): listed with their state, added
// after the form is checked, switched, removed; in a chat's details — switched for that chat.
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ICON_NAMES, NativeProvider, type IconSet, type Install } from '../src/native/index.ts'
import {
  ConnectionsScreen,
  SessionDetailsSheet,
  type ConnectionRow,
} from '../src/native/screens/buffcode/index.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const install: Install = {
  id: 'm',
  kind: 'machine',
  name: 'laptop',
  status: { kind: 'online' },
  attention: 0,
}
const row = (name: string, more: Partial<ConnectionRow> = {}): ConnectionRow => ({
  name,
  url: `https://${name}.example/mcp`,
  enabled: true,
  status: 'connected',
  managed: false,
  ...more,
})
const show = (props: Partial<Parameters<typeof ConnectionsScreen>[0]>) =>
  render(
    <NativeProvider icons={icons} locale="ru">
      <ConnectionsScreen install={install} status={install.status} connections={[]} {...props} />
    </NativeProvider>,
  )

test('each connection says what it is doing; the service’s own is shown and not opened', () => {
  show({
    connections: [
      row('wiki'),
      row('tracker', { status: 'needs_auth' }),
      row('extra', { over: true }),
      row('draw', { managed: true }),
    ],
  })
  // The person's «wiki» and the service's own «draw».
  expect(screen.getAllByText('Подключено').length).toBe(2)
  expect(screen.getByText('Нужен вход')).toBeTruthy()
  expect(screen.getAllByText('Сверх предела').length).toBe(1)
  expect(screen.getByText(/те, что «сверх предела», не работают/)).toBeTruthy()
  expect(screen.getByText('Встроено — изменить нельзя.')).toBeTruthy()
})

test('a new connection is saved once its form is right; the errors show after the first try', () => {
  const onSave = vi.fn()
  const check = (form: { name: string }) => (form.name ? {} : { name: 'Введите имя.' })
  show({ onSave, check })
  fireEvent.click(screen.getByRole('button', { name: 'Добавить подключение' }))
  expect(screen.queryByText('Введите имя.')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Добавить' }))
  expect(screen.getByText('Введите имя.')).toBeTruthy()
  expect(onSave).not.toHaveBeenCalled()
  fireEvent.change(screen.getByLabelText('Имя'), { target: { value: 'wiki' } })
  fireEvent.change(screen.getByLabelText('Адрес'), { target: { value: 'https://w.example' } })
  fireEvent.click(screen.getByRole('button', { name: 'Добавить' }))
  expect(onSave).toHaveBeenCalledWith(
    { name: 'wiki', url: 'https://w.example', headerName: '', headerValue: '', dropHeader: false },
    undefined,
  )
})

test('a connection is switched and removed from its sheet; the limit stops a new one', () => {
  const onToggle = vi.fn()
  const onRemove = vi.fn()
  show({ connections: [row('wiki')], max: 1, onToggle, onRemove })
  expect(
    screen.getByRole('button', { name: 'Добавить подключение' }).getAttribute('aria-disabled'),
  ).toBe('true')
  fireEvent.click(screen.getByText('wiki'))
  // The switch is a field of the form (C1-27): «Сохранить» applies it with the rest.
  fireEvent.click(screen.getByRole('checkbox', { name: 'Подключение включено' }))
  expect(onToggle).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }))
  expect(onToggle).toHaveBeenCalledWith('wiki', false)
  fireEvent.click(screen.getByText('wiki'))
  fireEvent.click(screen.getByRole('button', { name: 'Удалить' }))
  expect(onRemove).not.toHaveBeenCalled()
  fireEvent.click(screen.getAllByRole('button', { name: 'Удалить' }).at(-1)!)
  expect(onRemove).toHaveBeenCalledWith('wiki')
})

test('in a chat’s details a connection is turned off for that chat alone', () => {
  const onConnection = vi.fn()
  render(
    <NativeProvider icons={icons} locale="ru">
      <SessionDetailsSheet
        details={{
          directory: '/w',
          origin: 'phone',
          created: 'сегодня',
          mcp: [
            { name: 'wiki', ok: true, on: true },
            { name: 'tracker', ok: true, on: false },
          ],
          lsp: [],
        }}
        onConnection={onConnection}
      />
    </NativeProvider>,
  )
  expect(screen.getByText('Выключено в этом чате')).toBeTruthy()
  fireEvent.click(screen.getByRole('checkbox', { name: 'wiki' }))
  expect(onConnection).toHaveBeenCalledWith('wiki', false)
})
