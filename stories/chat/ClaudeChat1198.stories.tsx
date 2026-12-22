import type { Meta, StoryObj } from '@storybook/react-vite'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  ChatHostProvider,
  ClaudeChatNote,
  TurnView,
  useLocale,
  type ChatHost,
} from '../../src/react/index.ts'
import { chatWords, foldChat, type MessageRec } from '../../src/shared/chat/index.ts'
import { appFrame } from './frame.tsx'
import { ShellDemo } from './ShellDemo.tsx'
import { ChatDemo } from './TranscriptDemo.tsx'

/**
 * A chat started in Claude Code, on the web (autonomous-dev/cloud-front#1198): it is followed
 * here as Claude Code writes it and continued only there. Where the composer was stands a note
 * that says so and offers a branch or a new chat; while Claude Code works the turn shows «Working».
 */
const meta = {
  title: 'Chat/Claude chat 1198',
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

function Screen({ running = false, hidden = false }: { running?: boolean; hidden?: boolean }) {
  return (
    <Host>
      <ShellDemo>
        <ChatDemo
          title="Сборка на CI"
          dock={<ClaudeChatNote hidden={hidden} onHide={noop} onBranch={noop} onNewChat={noop} />}
        >
          <Turns chat={running ? working : done} running={running} />
        </ChatDemo>
      </ShellDemo>
    </Host>
  )
}

/** The note in place of the composer: why there is nothing to type into, and the two ways on. */
export const Note: Story = { render: () => <Screen /> }

/** The note closed: one line, the same two actions as icons. */
export const NoteHidden: Story = { render: () => <Screen hidden /> }

/** Claude Code works on a turn typed there: the turn is «Working», the note stays. */
export const Working: Story = { render: () => <Screen running /> }
