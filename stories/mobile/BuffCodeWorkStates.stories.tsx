import type { Meta, StoryObj } from '@storybook/react-vite'
import { SessionScreen, type TimelineItem } from '../../src/native/screens/buffcode/index.ts'
import { activityOf, chatWords, clock, foldChat, piecesOf } from '../../src/shared/chat/index.ts'
import { workChat, type WorkChat, type WorkState } from '../chat/work-states.ts'
import { base } from './BuffCodeSession.stories.tsx'
import { withPhone } from './PhoneFrame.tsx'

/**
 * Every state of the agent's work (#1064, #1065) on the phone, from the same records and the
 * same fold as the web's stories («Chat/Work states»): the two are one design at two widths.
 */
const meta = {
  title: 'Mobile/BuffCode/WorkStates',
  decorators: [withPhone],
  parameters: { layout: 'centered' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

/** The chat as the phone's timeline: the person's words, each piece of the turn, the answer. */
function itemsOf(chat: WorkChat): TimelineItem[] {
  const t = chatWords('ru')
  const items: TimelineItem[] = []
  for (const row of foldChat(chat.messages, { running: chat.running, waiting: false })) {
    if (row.kind !== 'turn') continue
    const { turn } = row
    if (turn.user)
      items.push({ kind: 'user', id: turn.user.id, text: turn.user.text, when: '14:02' })
    const pieces = piecesOf(turn)
    pieces.forEach((piece, n) => {
      if (piece.kind === 'said')
        items.push({ kind: 'assistant', id: piece.said.id, markdown: piece.said.text, said: true })
      if (piece.kind !== 'work') return
      const activity = activityOf(piece.turn, t, 'ru', new Set(), n === pieces.length - 1)
      if (activity) items.push(activity)
    })
    if (turn.answer)
      items.push({ kind: 'assistant', id: turn.answer.id, markdown: turn.answer.text })
  }
  return items
}

function States({ state }: { state: WorkState }) {
  const chat = workChat(state)
  return (
    <SessionScreen
      {...base}
      running={chat.running}
      {...(chat.running ? { working: { elapsed: clock(chat.now) } } : {})}
      items={itemsOf(chat)}
    />
  )
}

export const ActionsRunning: Story = { render: () => <States state="running" /> }
export const ActionsDone: Story = { render: () => <States state="done" /> }
export const ThinkingNow: Story = { render: () => <States state="thinking" /> }
export const ThoughtDone: Story = { render: () => <States state="thought" /> }
export const Commands: Story = { render: () => <States state="commands" /> }
