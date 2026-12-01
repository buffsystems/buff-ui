// @vitest-environment jsdom
// #964: the person's cloud machine — its own statuses in the list, no permission mode and no
// terminal on its screens, the reading period said over them.
import { afterEach, expect, test } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import {
  CloudUsageScreen,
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
  type CloudUsage,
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
  expect(screen.getByText('ИИ-агент · Готовится…')).toBeTruthy()
  cleanup()
  render(wrap(<InstallRow install={{ ...cloud, reading: true }} />))
  expect(screen.getByText('ИИ-агент · На связи · Только чтение')).toBeTruthy()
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
  expect(screen.getByText(/с телефона, из браузера и с компьютера/)).toBeTruthy()
  expect(screen.queryByText(/машин/)).toBeNull()
})

test('the sign-in says what Buff is and never speaks of a machine (#994)', () => {
  render(wrap(<SignInScreen login="" password="" site />))
  expect(screen.getByText(/ИИ-агент, который делает работу/)).toBeTruthy()
  expect(screen.queryByText(/QR/)).toBeNull()
  cleanup()
  render(wrap(<SignInScreen login="" password="" />))
  expect(screen.getByText(/на телефоне, в браузере и на компьютере/)).toBeTruthy()
  expect(screen.queryByText(/машин/)).toBeNull()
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

// #1014: the unspent part of the weekly limit is carried over — both windows are larger for a while.
test('larger limits are said in one line under the windows; the plan’s own say nothing', () => {
  const usage: CloudUsage = {
    subscription: { status: 'active', plan: 'Pro' },
    windows: [
      { id: '5h', percent: 42 },
      { id: 'week', percent: 77 },
    ],
  }
  render(wrap(<CloudUsageScreen usage={{ ...usage, carryPct: 40 }} />))
  expect(
    screen.getByText(
      'Лимит увеличен на 40 % — перенесён неизрасходованный остаток прошлых недель.',
    ),
  ).toBeTruthy()
  // The shares are the service's own: counted against the larger limit already.
  expect(screen.getByText('Использовано 42%')).toBeTruthy()
  cleanup()
  render(
    <NativeProvider icons={icons} locale="en">
      <CloudUsageScreen usage={{ ...usage, carryPct: 40 }} />
    </NativeProvider>,
  )
  expect(
    screen.getByText('Limit raised by 40% — the unspent remainder of past weeks is carried over.'),
  ).toBeTruthy()
  for (const plain of [usage, { ...usage, carryPct: 0 }]) {
    cleanup()
    render(wrap(<CloudUsageScreen usage={plain} />))
    expect(screen.queryByText(/Лимит увеличен/)).toBeNull()
  }
  // No windows — nothing to be larger.
  cleanup()
  render(wrap(<CloudUsageScreen usage={{ ...usage, windows: [], carryPct: 40 }} />))
  expect(screen.queryByText(/Лимит увеличен/)).toBeNull()
})
