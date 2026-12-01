import type { Meta, StoryObj } from '@storybook/react-vite'
import { ChatHostProvider, TranscriptRows, useLocale } from '../../src/react/index.ts'
import {
  chatWords,
  foldChat,
  type Locale,
  type MessageRec,
  type PartRec,
} from '../../src/shared/chat/index.ts'
import { appFrame } from './frame.tsx'
import { ShellDemo } from './ShellDemo.tsx'
import { ChatDemo, DemoComposer } from './TranscriptDemo.tsx'

/**
 * The plate of a running turn (#1024), drawn by the real turn from a chat's records: its line is
 * the latest thing a person understands — the model's own sentence on its way, else the step in
 * words — with the clock beside it; under the closed line, how far it got, the action now and
 * the live reasoning. Once the turn is over the sentences are rows of its chain and the last
 * text is the answer.
 */
const meta = {
  title: 'Chat/Work progress',
  decorators: [appFrame],
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const WORDS = {
  ru: {
    ask: 'Разбери непрочитанную почту и скажи, что требует ответа',
    listed: 'Список получен — 71 непрочитанное письмо с 30 ноября по 14 сентября.',
    batch:
      'Партия 4 готова (назначенная задача NOC-29448, заявка на подбор, упоминание в RBCAI-625). Читаю 17–18 ноября.',
    thought:
      'Письма от 17 ноября в основном про тайминг первого квартала. Одно из них — отмена встречи, вложение не читается; пропущу его и вернусь отдельно.',
    answer:
      'Ответа ждут три письма: согласование задачи NOC-29448, заявка на подбор и вопрос по таймингу первого квартала.',
  },
  en: {
    ask: 'Go through the unread mail and tell me what needs a reply',
    listed: 'Got the list: 71 unread messages from 30 November back to 14 September.',
    batch:
      'Batch 4 is done (the assigned task NOC-29448, a hiring request, a mention in RBCAI-625). Reading 17–18 November.',
    thought:
      'The mail of 17 November is mostly about the first quarter’s timing. One of them cancels a meeting and its attachment cannot be read; I will skip it and come back.',
    answer:
      'Three messages wait for a reply: the approval of NOC-29448, the hiring request and the question about the first quarter’s timing.',
  },
} satisfies Record<Locale, Record<string, string>>

const shell = (id: string, command: string, done = true): PartRec => ({
  type: 'tool',
  id,
  name: 'bash',
  state: { status: done ? 'completed' : 'running', input: { command } },
  time: { created: 0, ran: 1000, ...(done ? { completed: 3000 } : {}) },
})
const said = (text: string): PartRec => ({ type: 'text', text })

type State = 'thinking' | 'action' | 'between' | 'sentence' | 'writing' | 'finished'

function partsOf(state: State, w: (typeof WORDS)[Locale]): PartRec[] {
  const first = [shell('t1', 'python3 list_unread.py --limit 100')]
  const batches = [
    ...first,
    said(w.listed),
    shell('t2', 'python3 read_batch.py --from 2026-11-25'),
    shell('t3', 'python3 read_batch.py --from 2026-11-19'),
    said(w.batch),
  ]
  switch (state) {
    case 'thinking':
      return [{ type: 'reasoning', text: w.thought, streaming: true }]
    case 'action':
      return [shell('t1', 'python3 list_unread.py --limit 100', false)]
    case 'between':
      return first
    case 'sentence':
      return [
        ...batches,
        shell('t4', 'python3 read_batch.py --from 2026-11-17', false),
        { type: 'reasoning', text: w.thought, streaming: true },
      ]
    case 'writing':
    case 'finished':
      return [...batches, shell('t4', 'python3 read_batch.py --from 2026-11-17'), said(w.answer)]
  }
}

function Progress({ state }: { state: State }) {
  const locale = useLocale()
  const w = WORDS[locale]
  const over = state === 'finished'
  const messages: MessageRec[] = [
    { type: 'user', id: 'u1', text: w.ask, time: { created: 0 } },
    {
      type: 'assistant',
      id: 'a1',
      content: partsOf(state, w),
      time: { created: 1, ...(over ? { completed: 72_000 } : {}) },
    },
    ...(over
      ? [
          {
            type: 'idle' as const,
            id: 'i1',
            outcome: 'succeeded' as const,
            time: { created: 72_000 },
          },
        ]
      : []),
  ]
  return (
    <ShellDemo>
      <ChatDemo dock={<DemoComposer />}>
        <ChatHostProvider host={{ t: chatWords(locale), locale }}>
          <TranscriptRows
            rows={foldChat(messages, { running: !over, waiting: false })}
            density="normal"
            now={42_000}
            busy={!over}
            actions={{}}
            links={null}
            summaryOf={null}
          />
        </ChatHostProvider>
      </ChatDemo>
    </ShellDemo>
  )
}

/** Nothing readable yet: «Думает», and the reasoning's window under the line. */
export const Thinking: Story = { render: () => <Progress state="thinking" /> }
/** A step under way and no sentence yet: the line is the step; under it only the count. */
export const Action: Story = { render: () => <Progress state="action" /> }
/** Between two steps, no sentence: the step done last — not a bare «Думает». */
export const BetweenSteps: Story = { render: () => <Progress state="between" /> }
/** The model's latest sentence is the line; under it the action now and the live reasoning. */
export const Sentence: Story = { render: () => <Progress state="sentence" /> }
/** The text after the last step is written: «Пишет ответ», the text itself under the line. */
export const Writing: Story = { render: () => <Progress state="writing" /> }
/** Over: a quiet summary; the sentences are in the chain, the last text is the answer. */
export const Finished: Story = { render: () => <Progress state="finished" /> }
