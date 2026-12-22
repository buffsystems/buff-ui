import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  ClaudeCodeScreen,
  MachineSettingsScreen,
  type ClaudeCodeView,
  type Install,
} from '../../src/native/index.ts'
import { withPhone } from './PhoneFrame.tsx'

/**
 * Claude Code of the paired computer on the phone (autonomous-dev/cloud-front#1174): its sign-in,
 * the limits of its plan and its sessions running outside Buff Code. The state's words come from
 * the computer — the same the Buff Code window shows.
 */
const meta = {
  title: 'Mobile/Machine/Claude Code 1174',
  decorators: [withPhone],
  parameters: { layout: 'centered' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const online = { kind: 'online' } as const
const laptop: Install = {
  id: 'm',
  kind: 'machine',
  name: 'MacBook Pro',
  status: online,
  attention: 0,
}
const about =
  'Его модели есть в списке моделей, пока Claude Code установлен. Buff Code запускает ваш Claude Code и не читает и не хранит его вход.'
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
      usedPct: 41,
      used: 'израсходовано 41 %',
      reset: 'обновится через 4 д 3 ч',
      tone: 'ok',
    },
  ],
  about,
}
const sessions = [
  { pid: 7, session: 'abc', name: 'shop', directory: '/Users/anna/projects/shop', busy: true },
  { pid: 8, session: 'def', name: 'Правки сайта', directory: '/Users/anna/site', busy: false },
]

export const SignedIn: Story = {
  render: () => (
    <ClaudeCodeScreen
      install={laptop}
      status={online}
      view={signedIn}
      sessions={sessions}
      onRefresh={() => {}}
    />
  ),
}

/** A plan without the 5-hour window; the weekly one is close to its end. */
export const WeekOnlyLow: Story = {
  render: () => (
    <ClaudeCodeScreen
      install={laptop}
      status={online}
      view={{
        ...signedIn,
        line: 'Вход выполнен · план pro',
        windows: [
          {
            id: 'week',
            label: 'Лимит на неделю',
            usedPct: 93,
            used: 'израсходовано 93 %',
            reset: 'обновится через 2 д 0 ч',
            tone: 'low',
          },
          {
            id: 'week:opus',
            label: 'Лимит на неделю · opus',
            usedPct: 100,
            used: 'израсходовано 100 %',
            reset: 'обновится через 2 д 0 ч',
            tone: 'exhausted',
          },
        ],
      }}
      sessions={[]}
    />
  ),
}

export const ExpiresSoonApiKey: Story = {
  render: () => (
    <ClaudeCodeScreen
      install={laptop}
      status={online}
      view={{
        ...signedIn,
        expires: 'Вход действует до 22 дек. 2026 г.',
        warn: ['Вход в Claude Code скоро истечёт. Запустите claude в терминале и войдите заново.'],
        notes: [
          'Задан ANTHROPIC_API_KEY: Claude Code списывает запросы с этого ключа, а не с лимитов плана',
        ],
        windows: [],
      }}
      sessions={sessions.slice(0, 1)}
      acting={{ pid: 7, what: 'continue' }}
    />
  ),
}

export const SignedOut: Story = {
  render: () => (
    <ClaudeCodeScreen
      install={laptop}
      status={online}
      view={{
        state: 'signed-out',
        line: 'Вход в Claude Code не выполнен. Запустите claude в терминале и войдите там.',
        version: 'версия 2.1.0',
        warn: [],
        notes: [],
        windows: [],
        about,
      }}
      sessions={[]}
    />
  ),
}

export const Loading: Story = {
  render: () => <ClaudeCodeScreen install={laptop} status={online} loading />,
}

export const Failed: Story = {
  render: () => <ClaudeCodeScreen install={laptop} status={online} failed />,
}

export const SettingsRow: Story = {
  render: () => (
    <MachineSettingsScreen
      install={laptop}
      status={online}
      pages={['memory', 'connections', 'plugins', 'claude', 'import', 'setup']}
    />
  ),
}
