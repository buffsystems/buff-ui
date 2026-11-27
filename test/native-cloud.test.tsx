// @vitest-environment jsdom
// #964: the person's cloud machine — its own statuses in the list, no permission mode and no
// terminal on its screens, the reading period said over them.
import { afterEach, expect, test } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import {
  ICON_NAMES,
  InstallRow,
  makeTranslate,
  NativeProvider,
  NewSessionScreen,
  originLabel,
  ProjectsScreen,
  SessionsScreen,
  SignInScreen,
  sessionViews,
  statusLabel,
  type CloudState,
  type IconSet,
  type Install,
} from '../src/native/index.ts'
// The index also re-exports the tool cards' `statusTone`: the install's own is taken by its file.
import { statusTone } from '../src/native/screens/status.tsx'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const wrap = (children: ReactNode) => (
  <NativeProvider icons={icons} locale="ru">
    {children}
  </NativeProvider>
)
const cloud: Install = {
  id: 'c',
  kind: 'machine',
  name: 'Buff Cloud',
  cloud: true,
  status: { kind: 'online' },
  attention: 0,
}
const STATES: CloudState[] = ['waking', 'noSubscription', 'blocked', 'failed', 'silent']

test('every cloud state has its own words in both languages', () => {
  for (const locale of ['ru', 'en'] as const) {
    const t = makeTranslate(locale)
    const labels = STATES.map((state) => statusLabel(t, { kind: 'cloud', state }))
    expect(new Set(labels).size).toBe(STATES.length)
    for (const state of STATES) {
      for (const key of [`cloud.${state}`, `cloud.${state}Title`, `cloud.${state}Text`])
        expect(t(key)).not.toBe(key)
    }
  }
  expect(statusTone({ kind: 'cloud', state: 'waking' })).toBe('neutral')
  expect(statusTone({ kind: 'cloud', state: 'blocked' })).toBe('crit')
})

test('the list names a cloud machine, its state and its reading period', () => {
  render(wrap(<InstallRow install={{ ...cloud, status: { kind: 'cloud', state: 'waking' } }} />))
  expect(screen.getByText('Облачная машина · Поднимается…')).toBeTruthy()
  cleanup()
  render(wrap(<InstallRow install={{ ...cloud, reading: true }} />))
  expect(screen.getByText('Облачная машина · На связи · Только чтение')).toBeTruthy()
})

test('a cloud machine offers no terminal and no «changes»: its folder is not a repository', () => {
  expect(sessionViews()).toEqual(['session', 'changes', 'files', 'terminal'])
  expect(sessionViews(true)).toEqual(['session', 'files'])
})

test('a new session on a cloud machine has no permission mode to choose', () => {
  const online = { kind: 'online' } as const
  render(wrap(<NewSessionScreen install={{ ...cloud, cloud: false }} status={online} />))
  expect(screen.queryByText('Режим разрешений')).toBeTruthy()
  cleanup()
  render(wrap(<NewSessionScreen install={cloud} status={online} />))
  expect(screen.queryByText('Режим разрешений')).toBeNull()
})

test('an empty cloud machine does not send the person to a computer', () => {
  const online = { kind: 'online' } as const
  // #972 (PR-02): with no project made yet the cloud machine's screen stays whole — its chats
  // need no project — and says what a project is for.
  render(wrap(<ProjectsScreen install={cloud} status={online} projects={[]} />))
  expect(screen.getByText(/Проектов пока нет\. Чаты идут и без проекта/)).toBeTruthy()
  expect(screen.queryByText(/на компьютере/)).toBeNull()
  cleanup()
  render(
    wrap(<ProjectsScreen install={{ ...cloud, cloud: false }} status={online} projects={[]} />),
  )
  expect(screen.getByText(/на компьютере/)).toBeTruthy()
  cleanup()
  render(wrap(<SessionsScreen install={cloud} status={online} sessions={[]} />))
  expect(screen.queryByText(/из окна или из консоли/)).toBeNull()
  expect(screen.getByText(/на вашей облачной машине/)).toBeTruthy()
})

test('the sign-in of the chat’s website says what the site is; the app’s keeps its words', () => {
  render(wrap(<SignInScreen login="" password="" site />))
  expect(screen.getByText(/Buff Code в браузере/)).toBeTruthy()
  expect(screen.queryByText(/QR/)).toBeNull()
  cleanup()
  render(wrap(<SignInScreen login="" password="" />))
  expect(screen.getByText(/без QR-кода/)).toBeTruthy()
})

test('a session from a browser is named so, one from a device it cannot tell — neutrally', () => {
  for (const locale of ['ru', 'en'] as const) {
    const t = makeTranslate(locale)
    const labels = (['window', 'console', 'phone', 'browser', 'device'] as const).map((o) =>
      originLabel(t, o),
    )
    expect(new Set(labels).size).toBe(5)
    for (const label of labels) expect(label).not.toMatch(/^buffcode\./)
  }
  const t = makeTranslate('ru')
  expect(originLabel(t, 'browser')).toBe('браузер')
  expect(originLabel(t, 'device')).toBe('с устройства')
  // «Started from» in the details takes a noun.
  expect(originLabel(t, 'device', true)).toBe('устройство')
  expect(originLabel(t, 'phone', true)).toBe('телефон')
})
