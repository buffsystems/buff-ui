// @vitest-environment jsdom
// #1247: the menu stands before «back» on every screen of a machine, not only on the root ones.
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactElement } from 'react'
import {
  ChatSearchScreen,
  CloudStateScreen,
  ICON_NAMES,
  ImprovePickScreen,
  ImproveSettingsScreen,
  MachineShell,
  NativeProvider,
  NewSessionScreen,
  TopBar,
  type ChatSearch,
  type IconSet,
  type Install,
} from '../src/native/index.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const show = (node: ReactElement) =>
  render(
    <NativeProvider icons={icons} locale="ru">
      {node}
    </NativeProvider>,
  )
const buttons = () =>
  screen.getAllByRole('button').map((b) => b.getAttribute('aria-label') ?? b.textContent)

const install: Install = {
  id: 'm1',
  kind: 'machine',
  name: 'Студия',
  status: { kind: 'online' },
  attention: 0,
}
const search: ChatSearch = {
  query: '',
  setQuery: vi.fn(),
  groups: [],
  text: 'off',
  more: vi.fn(),
  loadingMore: false,
}
type Bar = { onMenu?: () => void; onBack?: () => void }
const SCREENS: [string, (bar: Bar) => ReactElement][] = [
  ['the top bar', (bar) => <TopBar title="Чат" {...bar} />],
  [
    'a machine screen',
    (bar) => (
      <MachineShell install={install} status={install.status} title="Чат" {...bar}>
        {null}
      </MachineShell>
    ),
  ],
  [
    'a new chat',
    (bar) => <NewSessionScreen install={install} status={install.status} choice={{}} {...bar} />,
  ],
  ['the chat search', (bar) => <ChatSearchScreen search={search} {...bar} />],
  ['a cloud machine not up', (bar) => <CloudStateScreen name="Buff" state="waking" {...bar} />],
  ['the chats to hand over', (bar) => <ImprovePickScreen chats={[]} {...bar} />],
  [
    'the handing over',
    (bar) => <ImproveSettingsScreen ask every={50} sent={[]} signedIn {...bar} />,
  ],
]

test.each(SCREENS)('%s: the menu, then back, each with its own press', (_name, view) => {
  const onMenu = vi.fn()
  const onBack = vi.fn()
  show(view({ onMenu, onBack }))
  expect(buttons().slice(0, 2)).toEqual(['Открыть меню', 'Назад'])
  fireEvent.click(screen.getByLabelText('Открыть меню'))
  expect(onMenu).toHaveBeenCalledOnce()
  expect(onBack).not.toHaveBeenCalled()
  fireEvent.click(screen.getByLabelText('Назад'))
  expect(onBack).toHaveBeenCalledOnce()
})

test('no menu to open: back alone; a root screen: the menu alone', () => {
  show(<TopBar title="Настройки" onBack={() => undefined} />)
  expect(buttons()).toEqual(['Назад'])
  cleanup()
  show(
    <MachineShell
      install={install}
      status={install.status}
      title="Проекты"
      onMenu={() => undefined}
    >
      {null}
    </MachineShell>,
  )
  expect(buttons()).toEqual(['Открыть меню'])
})
