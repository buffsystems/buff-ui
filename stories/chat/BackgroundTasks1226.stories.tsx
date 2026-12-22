import type { Meta, StoryObj } from '@storybook/react-vite'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  ChatHostProvider,
  BackgroundTasks,
  TurnView,
  useLocale,
  type ChatHost,
} from '../../src/react/index.ts'
import { chatWords, foldChat, type MessageRec } from '../../src/shared/chat/index.ts'
import { appFrame } from './frame.tsx'
import { ShellDemo } from './ShellDemo.tsx'
import { ChatDemo, DemoComposer } from './TranscriptDemo.tsx'

/** The background tasks a chat holds (#1226), over the web's message box: the count and the list. */
const meta = {
  title: 'Chat/Background tasks 1226',
  decorators: [appFrame],
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const noop = () => undefined
const links = { href: () => null, open: noop, textHref: () => null, textOpen: noop }

const done: MessageRec[] = [
  { type: 'user', id: 'u1', text: 'Почему падает сборка на CI?', time: { created: 0 } },
  {
    type: 'assistant',
    id: 'a1',
    content: [
      {
        type: 'text',
        text: 'Сборка падает на шаге миграций: в CI нет переменной DATABASE_URL. Добавил её в workflow и перезапустил — прошло.',
      },
    ],
    time: { created: 1, completed: 4000 },
  },
  { type: 'idle', id: 'i1', outcome: 'succeeded', time: { created: 4000 } },
]
/** The person typed on in Claude Code: the new turn is on its way. */
const working: MessageRec[] = [
  ...done,
  {
    type: 'user',
    id: 'u2',
    text: 'Добавь проверку миграций в pre-commit',
    time: { created: 5000 },
  },
  {
    type: 'assistant',
    id: 'a2',
    content: [{ type: 'text', text: 'Смотрю, как устроены хуки в репозитории.' }],
    time: { created: 5001, completed: 7000 },
  },
]

function Host({ children }: { children: ReactNode }) {
  const locale = useLocale()
  const host = useMemo<ChatHost>(() => ({ t: chatWords(locale), locale }), [locale])
  return <ChatHostProvider host={host}>{children}</ChatHostProvider>
}

function Turns({ chat, running }: { chat: MessageRec[]; running: boolean }) {
  const [rows, setRows] = useState<ReturnType<typeof foldChat>>([])
  useEffect(() => setRows(foldChat(chat, { running, waiting: false })), [chat, running])
  const turns = rows.flatMap((row) => (row.kind === 'turn' ? [row.turn] : []))
  return (
    <>
      {turns.map((turn, i) => (
        <TurnView
          key={i}
          turn={turn}
          last={i === turns.length - 1}
          now={9000}
          density="normal"
          busy={running}
          previousModel={undefined}
          // The chat is not this app's to change: a branch from an answer is all a message offers.
          actions={{ branch: noop }}
          links={links}
        />
      ))}
    </>
  )
}

const tasks = [
  {
    id: 't1',
    kind: 'command',
    title: 'Ждать конца CI библиотеки ui',
    started: Date.now() - 760_000,
  },
  { id: 't2', kind: 'agent', title: 'Проверить вёрстку отчёта', started: Date.now() - 185_000 },
] as const

function Screen({ running = false, open = false }: { running?: boolean; open?: boolean }) {
  return (
    <Host>
      <ShellDemo>
        <ChatDemo
          title="Сборка на CI"
          dock={
            <>
              <BackgroundTasks tasks={tasks} waits={!running} onStop={noop} defaultOpen={open} />
              <DemoComposer {...(running ? { mode: 'stop' as const } : {})} />
            </>
          }
        >
          <Turns chat={running ? working : done} running={running} />
        </ChatDemo>
      </ShellDemo>
    </Host>
  )
}

export const Waits: Story = { render: () => <Screen /> }
export const Runs: Story = { render: () => <Screen running /> }
export const Opened: Story = { render: () => <Screen open /> }
