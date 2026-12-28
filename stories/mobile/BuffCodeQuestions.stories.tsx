import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  SessionScreen,
  type ActivityStep,
  type TimelineItem,
} from '../../src/native/screens/buffcode/index.ts'
import type { AskedItem } from '../../src/shared/chat-model.ts'
import { base } from './BuffCodeSession.stories.tsx'
import { withPhone } from './PhoneFrame.tsx'

/**
 * The agent's questions in the chat (#1093), as the web draws them: what it did before it asked,
 * a card with each question and what the person picked, what it did after the answer.
 * Answered — the card is open; skipped or still waiting — folded to its head.
 */
const meta = {
  title: 'Mobile/BuffCode/Questions',
  decorators: [withPhone],
  parameters: { layout: 'centered' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const step = (
  id: string,
  icon: ActivityStep['icon'],
  verb: string,
  target: string,
): ActivityStep => ({
  kind: 'step',
  id,
  icon,
  verb,
  target,
  status: 'done',
})

const ITEMS: AskedItem[] = [
  { header: 'Стек', question: 'На чём писать службу?', answer: ['Node.js'] },
  { header: 'Тесты', question: 'Какие тесты нужны?', answer: ['Модульные', 'Сквозные'] },
  {
    header: 'Канал',
    question: 'Куда слать уведомления?',
    answer: ['Почта и пуш в приложение'],
    own: true,
  },
]

const before: TimelineItem[] = [
  { kind: 'user', id: 'u', text: 'Сделай службу уведомлений для заказов', when: '14:02' },
  {
    kind: 'assistant',
    id: 'a:x0',
    markdown: 'Посмотрю, как устроены соседние службы, прежде чем выбирать стек.',
    said: true,
  },
  {
    kind: 'activity',
    id: 'u:activity',
    state: 'done',
    line: 'Работал 6 с · 3 шага',
    rows: [
      step('t1', 'read', 'Прочитал файл', 'services/orders/package.json'),
      step('t2', 'read', 'Прочитал файл', 'services/billing/package.json'),
      step('t3', 'shell', 'Выполнил команду', 'ls services'),
    ],
  },
]

/** Answered: the work before, the card open with each pick, the work after, the answer. */
export const Answered: Story = {
  render: () => (
    <SessionScreen
      {...base}
      items={[
        ...before,
        { kind: 'asked', id: 'q1', status: 'answered', items: ITEMS },
        {
          kind: 'activity',
          id: 'u:t5:activity',
          state: 'done',
          line: 'Работал 21 с · 4 шага',
          rows: [
            step('t5', 'shell', 'Выполнил команду', 'mkdir -p services/notify && npm init -y'),
            step('t6', 'edit', 'Создал файл', 'services/notify/src/index.ts'),
            step('t7', 'edit', 'Создал файл', 'services/notify/test/send.test.ts'),
            step('t8', 'shell', 'Выполнил команду', 'npm test'),
          ],
        },
        {
          kind: 'assistant',
          id: 'a:x9',
          markdown:
            'Служба готова: **Node.js**, модульные и сквозные тесты, уведомления уходят на почту и пушем в приложение.',
        },
      ]}
    />
  ),
}

/** Still waiting: the dock asks; the card is the turn's place — folded to its head. */
export const Waiting: Story = {
  render: () => (
    <SessionScreen
      {...base}
      working={{ since: Date.now() - 26_000 }}
      items={[
        ...before,
        {
          kind: 'asked',
          id: 'q1',
          status: 'waiting',
          items: ITEMS.map((item) => ({ ...item, answer: [], own: false })),
        },
      ]}
    />
  ),
}

/** Skipped: the card says so, folded; the questions open under it, each without an answer. */
export const Skipped: Story = {
  render: () => (
    <SessionScreen
      {...base}
      items={[
        ...before,
        {
          kind: 'asked',
          id: 'q1',
          status: 'dismissed',
          items: ITEMS.map((item) => ({ ...item, answer: [], own: false })),
        },
        {
          kind: 'activity',
          id: 'u:t5:activity',
          state: 'done',
          line: 'Работал 3 с · 1 шаг',
          rows: [
            step('t5', 'shell', 'Выполнил команду', 'mkdir -p services/notify && npm init -y'),
          ],
        },
        {
          kind: 'assistant',
          id: 'a:x9',
          markdown:
            'Вопросы пропущены — беру то, что уже есть в соседних службах: Node.js и модульные тесты.',
        },
      ]}
    />
  ),
}
