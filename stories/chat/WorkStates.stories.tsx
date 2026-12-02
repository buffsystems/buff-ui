import type { Meta, StoryObj } from '@storybook/react-vite'
import { ChatHostProvider, TranscriptRows, useLocale } from '../../src/react/index.ts'
import { chatWords, foldChat, type Density } from '../../src/shared/chat/index.ts'
import { appFrame } from './frame.tsx'
import { ShellDemo } from './ShellDemo.tsx'
import { ChatDemo, DemoComposer } from './TranscriptDemo.tsx'
import { workChat, type WorkState } from './work-states.ts'

/**
 * Every state of the agent's work (#1064, #1065) on the web and in the desktop window, drawn by
 * the real turn from the same records the phone's stories use («Mobile/BuffCode/WorkStates»):
 * actions at work and over, the model's reasoning live and finished, commands that run, ended
 * and failed. A press on a line opens it; the same press opens it on the phone.
 */
const meta = {
  title: 'Chat/Work states',
  decorators: [appFrame],
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

function States({ state, density = 'normal' }: { state: WorkState; density?: Density }) {
  const locale = useLocale()
  const chat = workChat(state)
  return (
    <ShellDemo>
      <ChatDemo dock={<DemoComposer />}>
        <ChatHostProvider host={{ t: chatWords(locale), locale }}>
          <TranscriptRows
            rows={foldChat(chat.messages, { running: chat.running, waiting: false })}
            density={density}
            now={chat.now}
            busy={chat.running}
            actions={{}}
            links={null}
            summaryOf={null}
          />
        </ChatHostProvider>
      </ChatDemo>
    </ShellDemo>
  )
}

/** Actions at work: the parts that are over, the text between them, the part that runs. */
export const ActionsRunning: Story = { render: () => <States state="running" /> }
/** Actions over: each part with its time, its counts and the kinds of its actions. */
export const ActionsDone: Story = { render: () => <States state="done" /> }
/** The model reasons right now: its words under the line as they come. */
export const ThinkingNow: Story = { render: () => <States state="thinking" /> }
/** Finished reasoning: a row among the steps that opens its text. */
export const ThoughtDone: Story = { render: () => <States state="thought" /> }
/** Commands: one that failed, one that ended, one that still runs — and what they printed. */
export const Commands: Story = { render: () => <States state="commands" /> }
