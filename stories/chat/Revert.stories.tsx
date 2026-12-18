import type { Meta, StoryObj } from '@storybook/react-vite'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  ChatHostProvider,
  RevertDialog,
  RevertedBar,
  TurnView,
  useLocale,
  type ChatHost,
} from '../../src/react/index.ts'
import {
  chatWords,
  foldChat,
  type MessageRec,
  type RevertPreview,
} from '../../src/shared/chat/index.ts'
import { appFrame } from './frame.tsx'
import { ShellDemo } from './ShellDemo.tsx'
import { ChatDemo, DemoComposer } from './TranscriptDemo.tsx'

/**
 * Откат и ответвление в окне и вебе (#1159): «Откатить сюда» под запросом рядом с «Изменить»,
 * «Ответвить отсюда» под ответом; один вопрос перед откатом и одна полоса после него.
 */
const meta = {
  title: 'Chat/Revert',
  decorators: [appFrame],
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const noop = () => undefined
const links = { href: () => null, open: noop, textHref: () => null, textOpen: noop }

const chat: MessageRec[] = [
  { type: 'user', id: 'u1', text: 'Сделай страницу-визитку для кофейни', time: { created: 0 } },
  {
    type: 'assistant',
    id: 'a1',
    content: [
      { type: 'text', text: 'Готово: index.html и styles.css — шапка, меню и адрес с картой.' },
    ],
    time: { created: 1, completed: 4000 },
  },
  { type: 'idle', id: 'i1', outcome: 'succeeded', time: { created: 4000 } },
  { type: 'user', id: 'u2', text: 'Сделай фон тёмным', time: { created: 5000 } },
  {
    type: 'assistant',
    id: 'a2',
    content: [{ type: 'text', text: 'Поменял фон на тёмный и поднял контраст текста.' }],
    time: { created: 5001, completed: 9000 },
  },
  { type: 'idle', id: 'i2', outcome: 'succeeded', time: { created: 9000 } },
]

const FILES: RevertPreview = {
  snapshots: true,
  files: [
    { path: 'styles.css', added: 18, removed: 6, status: 'modified' },
    { path: 'dark.css', added: 24, status: 'added' },
  ],
}
const EDITED: RevertPreview = {
  snapshots: true,
  files: [
    { path: 'styles.css', added: 18, removed: 6, status: 'modified', external: true },
    { path: 'dark.css', added: 24, status: 'added' },
  ],
}

function Host({ children }: { children: ReactNode }) {
  const locale = useLocale()
  const host = useMemo<ChatHost>(() => ({ t: chatWords(locale), locale }), [locale])
  return <ChatHostProvider host={host}>{children}</ChatHostProvider>
}

function Turns() {
  const [rows, setRows] = useState<ReturnType<typeof foldChat>>([])
  useEffect(() => setRows(foldChat(chat, { running: false, waiting: false })), [])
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
          busy={false}
          previousModel={undefined}
          actions={{ edit: noop, retry: noop, branch: noop, revert: noop }}
          links={links}
        />
      ))}
    </>
  )
}

function Screen({ dock, children }: { dock?: ReactNode; children?: ReactNode }) {
  return (
    <Host>
      <ShellDemo>
        <ChatDemo title="Визитка кофейни" dock={dock ?? <DemoComposer />}>
          <Turns />
        </ChatDemo>
      </ShellDemo>
      {children}
    </Host>
  )
}

/** Действия под сообщениями: у запроса — копировать, изменить, откатить; у ответа — ответвить. */
export const Actions: Story = { render: () => <Screen /> }

/** Папка не под git: прежний вид файлов не хранится — откатится только переписка. */
export const AskNoGit: Story = {
  render: () => (
    <Screen>
      <RevertDialog
        open
        preview={{ snapshots: false, files: [] }}
        onRevert={noop}
        onCancel={noop}
      />
    </Screen>
  ),
}

/** После сообщения файлы не менялись: только переписка. */
export const AskChatOnly: Story = {
  render: () => (
    <Screen>
      <RevertDialog open preview={{ snapshots: true, files: [] }} onRevert={noop} onCancel={noop} />
    </Screen>
  ),
}

/** Откат вернёт и файлы: они названы, можно откатить только переписку. */
export const AskWithFiles: Story = {
  render: () => (
    <Screen>
      <RevertDialog open preview={FILES} onRevert={noop} onCancel={noop} />
    </Screen>
  ),
}

/** Файл потом правили вне чата: он помечен, откат затрёт эти правки. */
export const AskOverwrites: Story = {
  render: () => (
    <Screen>
      <RevertDialog open preview={EDITED} onRevert={noop} onCancel={noop} />
    </Screen>
  ),
}

/** После отката: полоса над полем ввода и «Вернуть как было». */
export const Reverted: Story = {
  render: () => (
    <Screen
      dock={
        <>
          <RevertedBar files={2} onBringBack={noop} />
          <DemoComposer text="Сделай фон тёмным" />
        </>
      }
    />
  ),
}
