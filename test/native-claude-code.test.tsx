// @vitest-environment jsdom
// autonomous-dev/cloud-front#1174: Claude Code of the paired computer on the phone — whether it is
// signed in, the limits of its plan, and its sessions running outside Buff Code. The words of the
// state come from the computer; the screen lays them out.
import { afterEach, expect, test } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import {
  ClaudeCodeScreen,
  ICON_NAMES,
  MachineSettingsScreen,
  NativeProvider,
  type ClaudeCodeView,
  type IconSet,
  type Install,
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
const online = { kind: 'online' } as const
const laptop: Install = {
  id: 'm',
  kind: 'machine',
  name: 'MacBook Pro',
  status: online,
  attention: 0,
}
const signedIn: ClaudeCodeView = {
  state: 'signed-in',
  line: 'Вход выполнен · план max',
  version: 'версия 2.1.0',
  expires: 'Вход действует до 1 мар. 2027 г.',
  warn: [],
  notes: [],
  windows: [
    {
      id: '5h',
      label: 'Лимит на 5 часов',
      usedPct: 12,
      used: 'израсходовано 12 %',
      reset: 'обновится через 2 ч 30 мин',
      tone: 'ok',
    },
    {
      id: 'week',
      label: 'Лимит на неделю',
      usedPct: 93,
      used: 'израсходовано 93 %',
      reset: 'обновится через 2 д 0 ч',
      tone: 'low',
    },
  ],
  about: 'Buff Code запускает ваш Claude Code и не читает и не хранит его вход.',
}

test('signed in: the state, the limits of the plan with their bars, the sessions with their actions', () => {
  const did: string[] = []
  render(
    wrap(
      <ClaudeCodeScreen
        install={laptop}
        status={online}
        view={signedIn}
        sessions={[
          { pid: 7, session: 'abc', name: 'shop', directory: '/home/user/shop', busy: true },
          { pid: 8, session: 'def', name: 'Site fixes', directory: '/srv/site', busy: false },
        ]}
        onContinue={(row) => did.push(`continue:${row.session}`)}
        onStop={(row) => did.push(`stop:${row.pid}`)}
        onRefresh={() => did.push('refresh')}
      />,
    ),
  )
  expect(screen.getByText('Вход выполнен · план max')).toBeTruthy()
  expect(screen.getByText('версия 2.1.0')).toBeTruthy()
  expect(screen.getByText('Вход действует до 1 мар. 2027 г.')).toBeTruthy()
  expect(screen.getByText('израсходовано 93 % · обновится через 2 д 0 ч')).toBeTruthy()
  const bars = screen.getAllByRole('progressbar')
  expect(bars.map((bar) => bar.getAttribute('aria-valuenow'))).toEqual(['12', '93'])
  expect(screen.getByText('работает')).toBeTruthy()
  expect(screen.getByText('ждёт')).toBeTruthy()
  fireEvent.click(screen.getAllByText('Открыть в Buff Code')[1]!)
  // Stopping is asked about first: the session is the person's own work.
  fireEvent.click(screen.getAllByText('Остановить')[0]!)
  expect(did).toEqual(['continue:def'])
  expect(screen.getByText('Остановить эту сессию Claude Code?')).toBeTruthy()
  expect(
    screen.getByText(
      'Сессия в /home/user/shop будет остановлена. Её разговор останется у Claude Code.',
    ),
  ).toBeTruthy()
  fireEvent.click(screen.getAllByText('Остановить').at(-1)!)
  fireEvent.click(screen.getByLabelText('Обновить'))
  expect(did).toEqual(['continue:def', 'stop:7', 'refresh'])
})

test('a plan without limit windows says so; no session — says so', () => {
  render(
    wrap(
      <ClaudeCodeScreen
        install={laptop}
        status={online}
        view={{ ...signedIn, windows: [] }}
        sessions={[]}
      />,
    ),
  )
  expect(screen.getByText('Claude Code не назвал лимиты плана.')).toBeTruthy()
  expect(screen.getByText('Сейчас таких нет.')).toBeTruthy()
})

test('not signed in: what to do, no limits; warnings and notes are shown as the computer worded them', () => {
  const view: ClaudeCodeView = {
    ...signedIn,
    state: 'signed-out',
    line: 'Вход в Claude Code не выполнен. Запустите claude в терминале и войдите там.',
    windows: [],
    warn: [],
    notes: ['Задан ANTHROPIC_API_KEY'],
  }
  render(wrap(<ClaudeCodeScreen install={laptop} status={online} view={view} sessions={[]} />))
  expect(screen.getByText(view.line)).toBeTruthy()
  expect(screen.queryByText('Лимиты плана Claude Code')).toBeNull()
  expect(screen.getByText('Задан ANTHROPIC_API_KEY')).toBeTruthy()
  cleanup()
  render(
    wrap(
      <ClaudeCodeScreen
        install={laptop}
        status={online}
        view={{ ...signedIn, warn: ['Вход в Claude Code скоро истечёт.'] }}
      />,
    ),
  )
  expect(screen.getByRole('alert').textContent).toContain('Вход в Claude Code скоро истечёт.')
})

test('not installed: only that, without sessions; a read that failed offers to repeat', () => {
  const did: string[] = []
  render(
    wrap(
      <ClaudeCodeScreen
        install={laptop}
        status={online}
        view={{
          ...signedIn,
          state: 'missing',
          line: 'Claude Code на этом компьютере не установлен',
          windows: [],
        }}
      />,
    ),
  )
  expect(screen.getByText('Claude Code на этом компьютере не установлен')).toBeTruthy()
  expect(screen.queryByText('Сессии Claude Code, запущенные вне Buff Code')).toBeNull()
  cleanup()
  render(
    wrap(
      <ClaudeCodeScreen
        install={laptop}
        status={online}
        failed
        onRefresh={() => did.push('again')}
      />,
    ),
  )
  fireEvent.click(screen.getByText('Повторить'))
  expect(did).toEqual(['again'])
})

test('the computer’s settings list Claude Code as a page when asked to', () => {
  const opened: string[] = []
  render(
    wrap(
      <MachineSettingsScreen
        install={laptop}
        status={online}
        pages={['memory', 'claude']}
        onOpen={(page) => opened.push(page)}
      />,
    ),
  )
  fireEvent.click(screen.getByText('Claude Code'))
  expect(opened).toEqual(['claude'])
})
