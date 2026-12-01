import type { Meta, StoryObj } from '@storybook/react-vite'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  Button,
  ChatHostProvider,
  SentFiles,
  Turn,
  TurnView,
  useLocale,
  type ChatHost,
} from '../../src/react/index.ts'
import { chatWords, foldChat, type MessageRec, type SentFile } from '../../src/shared/chat/index.ts'
import { appFrame } from './frame.tsx'
import { ShellDemo } from './ShellDemo.tsx'
import {
  Answer,
  Ask,
  ChatDemo,
  DemoComposer,
  Reply,
  Summary,
  useTranscriptWords,
} from './TranscriptDemo.tsx'
import { LANDSCAPE, PORTRAIT, REDRAWN, SQUARE, STRIP } from '../sample-pictures.ts'

/**
 * Pictures in a chat (#1033): what the agent made and what the person sent are shown as small
 * previews of themselves — tiles of one height, wrapping — that open the whole picture; a
 * picture that cannot be shown small stays a file's card.
 */
const meta = {
  title: 'Chat/Pictures',
  decorators: [appFrame],
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const file = (id: string, name: string, more: Partial<SentFile> = {}): SentFile => ({
  id,
  path: name,
  name,
  mime: 'image/png',
  bytes: 184_000,
  ...more,
})
const DRAWN: Record<string, string> = {
  'sunset.png': LANDSCAPE,
  'lighthouse.png': PORTRAIT,
  'spending-by-month.png': SQUARE,
  'mountain-range-panorama-2026.png': STRIP,
}
const links = {
  href: (path: string) => `#file=${path}`,
  open: () => undefined,
  textHref: () => null,
  textOpen: () => undefined,
}

function Host({
  children,
  slow = false,
  broken = [],
  pictures = DRAWN,
  stamp,
}: {
  children: ReactNode
  /** Previews never come: the tiles hold their places. */
  slow?: boolean
  /** Paths the machine has no preview of. */
  broken?: string[]
  pictures?: Record<string, string>
  stamp?: number
}) {
  const locale = useLocale()
  const host = useMemo<ChatHost>(
    () => ({
      t: chatWords(locale),
      locale,
      readThumb: ({ path }) =>
        slow
          ? new Promise(() => undefined)
          : broken.includes(path) || !pictures[path]
            ? Promise.reject(new Error('No preview for this file'))
            : Promise.resolve({ uri: pictures[path]! }),
      readFile: async (path) => fetch(pictures[path] ?? LANDSCAPE).then((got) => got.blob()),
      ...(stamp !== undefined ? { picturesStamp: stamp } : {}),
    }),
    [locale, slow, broken, pictures, stamp],
  )
  return <ChatHostProvider host={host}>{children}</ChatHostProvider>
}

function Chat({ children }: { children: ReactNode }) {
  const t = useTranscriptWords()
  return (
    <ShellDemo>
      <ChatDemo dock={<DemoComposer />}>
        <Turn>
          <Ask />
          <Summary state="done" label={t.thought} />
          <Reply>
            {children}
            <Answer source={t.answerShort} />
          </Reply>
        </Turn>
      </ChatDemo>
    </ShellDemo>
  )
}

/** One picture: a tile, not a card; a press opens it beside the chat. */
export const One: Story = {
  render: () => (
    <Host>
      <Chat>
        <SentFiles files={[file('a', 'sunset.png', { width: 1600, height: 1000 })]} links={links} />
      </Chat>
    </Host>
  ),
}

/** Three pictures — a landscape, an upright one, a square — in one row that wraps on a phone. */
export const Three: Story = {
  render: () => (
    <Host>
      <Chat>
        <SentFiles
          files={[
            file('a', 'sunset.png'),
            file('b', 'lighthouse.png'),
            file('c', 'spending-by-month.png'),
          ]}
          links={links}
        />
      </Chat>
    </Host>
  ),
}

/** Many pictures and a document: the pictures wrap, the document stays a card under them. */
export const ManyWithDocument: Story = {
  render: () => (
    <Host>
      <Chat>
        <SentFiles
          files={[
            file('a', 'sunset.png'),
            file('b', 'lighthouse.png'),
            file('d', 'report-october.pdf', {
              mime: 'application/pdf',
              bytes: 1_240_000,
              note: 'Отчёт за октябрь',
            }),
            file('c', 'spending-by-month.png'),
            file('e', 'mountain-range-panorama-2026.png'),
            file('f', 'lighthouse.png', { id: 'f', path: 'lighthouse.png' }),
          ]}
          links={links}
        />
      </Chat>
    </Host>
  ),
}

/** Previews on their way: each tile holds its place — the announced proportions, else 4:3. */
export const Loading: Story = {
  render: () => (
    <Host slow>
      <Chat>
        <SentFiles
          files={[
            file('a', 'sunset.png', { width: 1600, height: 1000 }),
            file('b', 'lighthouse.png', { width: 900, height: 1200 }),
            file('c', 'spending-by-month.png'),
          ]}
          links={links}
        />
      </Chat>
    </Host>
  ),
}

/** A picture the machine has no preview of (too heavy, an unknown format) is a file's card. */
export const Broken: Story = {
  render: () => (
    <Host broken={['scan-600dpi.tiff']}>
      <Chat>
        <SentFiles
          files={[
            file('a', 'sunset.png'),
            file('x', 'scan-600dpi.tiff', { mime: 'image/tiff', bytes: 48_000_000 }),
          ]}
          links={links}
        />
      </Chat>
    </Host>
  ),
}

/** The opened picture where the app has no place of its own for a file: a dialog. */
export const Opened: Story = {
  render: () => (
    <Host>
      <Chat>
        <SentFiles files={[file('a', 'sunset.png'), file('b', 'lighthouse.png')]} links={null} />
      </Chat>
    </Host>
  ),
  play: async ({ canvasElement }) => {
    canvasElement.querySelector<HTMLElement>('.ui-picture__open')?.click()
  },
}

/** The agent redraws the same file: the stamp changes and the tile shows the new picture. */
export const Rewritten: Story = {
  render: function Render() {
    const [times, setTimes] = useState(0)
    return (
      <Host pictures={{ 'preview.png': times % 2 ? REDRAWN : LANDSCAPE }} stamp={times}>
        <Chat>
          <SentFiles files={[file('a', 'preview.png')]} links={links} />
          <Button variant="outline" size="sm" onClick={() => setTimes(times + 1)}>
            preview.png ↻
          </Button>
        </Chat>
      </Host>
    )
  },
}

const sentBy = (pictures: string[]): MessageRec[] => [
  {
    type: 'user',
    id: 'u1',
    text: 'Что на этих снимках?',
    files: [
      ...pictures.map((uri, i) => ({
        mime: 'image/svg+xml',
        name: `photo-${i + 1}.svg`,
        data: uri.slice(uri.indexOf(',') + 1),
      })),
      { mime: 'application/pdf', name: 'notes.pdf', data: 'AA==' },
    ],
    time: { created: 0 },
  },
  {
    type: 'assistant',
    id: 'a1',
    content: [{ type: 'text', text: 'Закат над холмами, маяк ночью и диаграмма расходов.' }],
    time: { created: 1, completed: 4000 },
  },
  { type: 'idle', id: 'i1', outcome: 'succeeded', time: { created: 4000 } },
]

/** The person's own pictures: the same tiles by their message's edge; a document stays a chip. */
export const SentByPerson: Story = {
  render: function Render() {
    const [turn, setTurn] = useState<ReturnType<typeof foldChat>[number] | null>(null)
    useEffect(() => {
      const row = foldChat(sentBy([LANDSCAPE, PORTRAIT, SQUARE]), {
        running: false,
        waiting: false,
      }).find((r) => r.kind === 'turn')
      setTurn(row ?? null)
    }, [])
    return (
      <Host>
        <ShellDemo>
          <ChatDemo dock={<DemoComposer />}>
            {turn?.kind === 'turn' && (
              <TurnView
                turn={turn.turn}
                last
                now={4000}
                density="normal"
                busy={false}
                previousModel={undefined}
                actions={{}}
                links={links}
              />
            )}
          </ChatDemo>
        </ShellDemo>
      </Host>
    )
  },
}
