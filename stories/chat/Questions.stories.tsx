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
 * The agent's questions in the transcript (#1093), drawn by the real turn from a chat's records:
 * what it did before it asked, a card with each question and what the person picked, what it did
 * after the answer. Answered — the card is open; skipped or still waiting — folded to its head.
 */
const meta = {
  title: 'Chat/Questions',
  decorators: [appFrame],
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const WORDS = {
  ru: {
    ask: 'Сделай службу уведомлений для заказов',
    first: 'Посмотрю, как устроены соседние службы, прежде чем выбирать стек.',
    stack: ['Стек', 'На чём писать службу?', 'Node.js (Recommended)', 'Go'],
    tests: ['Тесты', 'Какие тесты нужны?', 'Модульные', 'Сквозные', 'Нагрузочные'],
    channel: ['Канал', 'Куда слать уведомления?', 'Почта', 'Telegram'],
    own: 'Почта и пуш в приложение',
    answer:
      'Служба готова: **Node.js**, модульные и сквозные тесты, уведомления уходят на почту и пушем в приложение.',
    skipped:
      'Вопросы пропущены — беру то, что уже есть в соседних службах: Node.js и модульные тесты.',
  },
  en: {
    ask: 'Make a notification service for orders',
    first: 'I will look at how the neighbouring services are built before picking the stack.',
    stack: ['Stack', 'What should the service be written in?', 'Node.js (Recommended)', 'Go'],
    tests: ['Tests', 'Which tests are needed?', 'Unit', 'End-to-end', 'Load'],
    channel: ['Channel', 'Where should notifications go?', 'E-mail', 'Telegram'],
    own: 'E-mail and an app push',
    answer:
      'The service is ready: **Node.js**, unit and end-to-end tests, notifications go by e-mail and as an app push.',
    skipped:
      'The questions were skipped — I take what the neighbouring services use: Node.js and unit tests.',
  },
} satisfies Record<Locale, Record<string, string | string[]>>

type State = 'answered' | 'waiting' | 'skipped'
type W = (typeof WORDS)[Locale]

const SEC = 1000
let clock = 0
const tool = (
  name: string,
  input: Record<string, unknown>,
  took = 4,
  status: 'completed' | 'running' | 'error' = 'completed',
  more: { metadata?: unknown; error?: { message: string } } = {},
): PartRec => {
  const at = clock
  if (status !== 'running') clock += took * SEC
  return {
    type: 'tool',
    id: `t${at}`,
    name,
    state: { status, input, ...more },
    time: { created: at, ran: at, ...(status !== 'running' ? { completed: clock } : {}) },
  }
}
const shell = (command: string, took?: number) => tool('bash', { command }, took)
const read = (path: string) => tool('read', { path }, 1)
const said = (text: string): PartRec => ({ type: 'text', text })
const prompt = ([header, question, ...labels]: string[], multiple = false) => ({
  header,
  question,
  multiple,
  options: labels.map((label) => ({ label, description: '' })),
})

function partsOf(state: State, w: W): PartRec[] {
  clock = 2 * SEC
  const questions = [prompt(w.stack), prompt(w.tests, true), prompt(w.channel)]
  const before: PartRec[] = [
    said(w.first),
    read('services/orders/package.json'),
    read('services/billing/package.json'),
    shell('ls services'),
  ]
  if (state === 'waiting') return [...before, tool('question', { questions }, 0, 'running')]
  if (state === 'skipped')
    return [
      ...before,
      tool('question', { questions }, 12, 'error', {
        error: { message: 'The user dismissed this question' },
      }),
      shell('mkdir -p services/notify && npm init -y', 3),
      said(w.skipped),
    ]
  return [
    ...before,
    tool('question', { questions }, 41, 'completed', {
      metadata: { answers: [[w.stack[2]], [w.tests[2], w.tests[3]], [w.own]] },
    }),
    shell('mkdir -p services/notify && npm init -y', 3),
    tool('write', { filePath: 'services/notify/src/index.ts' }, 2),
    tool('write', { filePath: 'services/notify/test/send.test.ts' }, 2),
    shell('npm test', 14),
    said(w.answer),
  ]
}

function Asked({ state }: { state: State }) {
  const locale = useLocale()
  const over = state !== 'waiting'
  const content = partsOf(state, WORDS[locale])
  const ended = clock + 4 * SEC
  const messages: MessageRec[] = [
    { type: 'user', id: 'u1', text: WORDS[locale].ask, time: { created: 0 } },
    {
      type: 'assistant',
      id: 'a1',
      content,
      time: { created: 1, ...(over ? { completed: ended } : {}) },
    },
    ...(over
      ? [
          {
            type: 'idle' as const,
            id: 'i1',
            outcome: 'succeeded' as const,
            time: { created: ended },
          },
        ]
      : []),
  ]
  return (
    <ShellDemo>
      <ChatDemo dock={<DemoComposer />}>
        <ChatHostProvider host={{ t: chatWords(locale), locale }}>
          <TranscriptRows
            rows={foldChat(messages, { running: !over, waiting: !over })}
            density="normal"
            now={clock + 20 * SEC}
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

/** Answered: the work before, the card open with each pick, the work after, the answer. */
export const Answered: Story = { render: () => <Asked state="answered" /> }
/** Still waiting: the dock below asks; the card is the turn's place — folded to its head. */
export const Waiting: Story = { render: () => <Asked state="waiting" /> }
/** Skipped: the card says so, folded; the questions open under it, each without an answer. */
export const Skipped: Story = { render: () => <Asked state="skipped" /> }
