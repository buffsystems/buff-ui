// @vitest-environment jsdom
// The person's connections on the phone (#972: CO-04, R13-07; #1185): listed with their state,
// changed in a form of their real fields, switched, removed; in a chat's details — switched for that chat.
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

// #1185: the phone changes what is set up; a new connection is made on the computer or in the web.
test('nothing is added here: no «add» button, and an empty list says where connections come from', () => {
  show({ connections: [] })
  expect(screen.queryByRole('button', { name: /Добавить подключение/ })).toBeNull()
  expect(screen.getByText('Подключений пока нет')).toBeTruthy()
  expect(screen.getByText(/добавляется в Buff Code на компьютере или в веб-версии/)).toBeTruthy()
})

test('a connection by an address opens with its address and the names of its saved headers', () => {
  const onSave = vi.fn()
  const check = (form: { url: string }) => (form.url ? {} : { url: 'Введите адрес.' })
  show({ connections: [row('wiki', { headers: ['Authorization', 'X-Org'] })], onSave, check })
  fireEvent.click(screen.getByText('wiki'))
  expect((screen.getByLabelText('Адрес') as HTMLInputElement).value).toBe(
    'https://wiki.example/mcp',
  )
  expect(screen.getByText('Authorization')).toBeTruthy()
  expect(screen.getByText('X-Org')).toBeTruthy()
  expect(screen.queryByLabelText('Команда')).toBeNull()
  // One saved header goes, one gets a new value, a new one joins.
  fireEvent.click(screen.getByRole('button', { name: 'Убрать заголовок X-Org' }))
  fireEvent.change(screen.getByLabelText('Новое значение: Authorization'), {
    target: { value: 'Bearer 2' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Добавить заголовок' }))
  fireEvent.change(screen.getByLabelText('Заголовок 2: имя'), { target: { value: 'X-Team' } })
  fireEvent.change(screen.getByLabelText('Заголовок 2: значение'), { target: { value: 'core' } })
  // The errors show after the first try, and what was typed stays.
  fireEvent.change(screen.getByLabelText('Адрес'), { target: { value: '' } })
  expect(screen.queryByText('Введите адрес.')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }))
  expect(screen.getByText('Введите адрес.')).toBeTruthy()
  expect(onSave).not.toHaveBeenCalled()
  fireEvent.change(screen.getByLabelText('Адрес'), { target: { value: 'https://w.example' } })
  fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }))
  expect(onSave).toHaveBeenCalledWith(
    {
      kind: 'remote',
      name: 'wiki',
      url: 'https://w.example',
      headers: [
        { name: 'Authorization', value: 'Bearer 2', saved: true },
        { name: 'X-Team', value: 'core' },
      ],
      command: '',
      cwd: '',
      environment: [],
    },
    'wiki',
  )
})

test('a connection started by a command opens with the command, its folder and its variables', () => {
  const onSave = vi.fn()
  show({
    connections: [
      row('solidcraft', {
        kind: 'local',
        url: undefined,
        command: ['npx', '-y', 'solid craft'],
        cwd: 'tools',
        environment: ['API_KEY'],
      }),
    ],
    onSave,
  })
  // The list names the command, not an empty address.
  expect(screen.getByText('npx -y solid craft')).toBeTruthy()
  fireEvent.click(screen.getByText('solidcraft'))
  expect(screen.queryByLabelText('Адрес')).toBeNull()
  expect((screen.getByLabelText('Команда') as HTMLTextAreaElement).value).toBe(
    'npx\n-y\nsolid craft',
  )
  expect((screen.getByLabelText('Рабочая папка') as HTMLInputElement).value).toBe('tools')
  expect(screen.getByText('API_KEY')).toBeTruthy()
  fireEvent.change(screen.getByLabelText('Команда'), { target: { value: 'node\nserver.js' } })
  fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }))
  expect(onSave).toHaveBeenCalledWith(
    {
      kind: 'local',
      name: 'solidcraft',
      url: '',
      headers: [],
      command: 'node\nserver.js',
      cwd: 'tools',
      environment: [{ name: 'API_KEY', value: '', saved: true }],
    },
    'solidcraft',
  )
})

test('a command connection of an older Buff Code says to update it, and is not opened', () => {
  show({ connections: [row('legacy', { kind: 'local', url: undefined, outdated: true })] })
  expect(screen.getByText(/Обновите Buff Code на компьютере/)).toBeTruthy()
  fireEvent.click(screen.getByText('legacy'))
  expect(screen.queryByRole('button', { name: 'Сохранить' })).toBeNull()
})

// #1190: a record written by hand that the machine could not read — a form would wipe it.
test('a connection whose record cannot be read says to fix it on the computer, and is not opened', () => {
  const onSave = vi.fn()
  show({ connections: [row('tool', { status: 'failed', unreadable: true })], onSave })
  fireEvent.click(screen.getByText('tool'))
  expect(
    screen.getByText('Запись в файле настроек не читается — исправьте её на компьютере.'),
  ).toBeTruthy()
  expect(screen.queryByText('Сохранить')).toBeNull()
})

test('a connection is switched and removed from its sheet', () => {
  const onToggle = vi.fn()
  const onRemove = vi.fn()
  show({ connections: [row('wiki')], onToggle, onRemove })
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
