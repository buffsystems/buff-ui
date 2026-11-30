import type { Meta, StoryObj } from '@storybook/react-vite'
import { ThoughtPeek, Turn } from '../../src/react/index.ts'
import { appFrame } from './frame.tsx'
import { ShellDemo } from './ShellDemo.tsx'
import {
  Answer,
  Ask,
  ChatDemo,
  DemoComposer,
  Reply,
  StepsSummary,
  Summary,
  useTranscriptWords,
  type Density,
} from './TranscriptDemo.tsx'

/**
 * What the agent did in a turn: one line while collapsed; opened — a row per step, long runs
 * folded, a failed step the agent recovered from in a neutral colour. Three densities: Normal
 * (steps, no reasoning text), Thinking (reasoning between the steps), Verbose (what each step
 * took and gave, the tool's own id).
 */
const meta = {
  title: 'Chat/Activity',
  decorators: [appFrame],
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

function Opened({ density }: { density: Density }) {
  const t = useTranscriptWords()
  return (
    <ShellDemo>
      <ChatDemo dock={<DemoComposer />}>
        <Turn>
          <Ask />
          <StepsSummary state="done" label={t.done} open density={density} />
          <Reply>
            <Answer source={t.answerShort} />
          </Reply>
        </Turn>
      </ChatDemo>
    </ShellDemo>
  )
}

function ReasoningOnly({ open = false }) {
  const t = useTranscriptWords()
  return (
    <ShellDemo>
      <ChatDemo dock={<DemoComposer />}>
        <Turn>
          <Ask />
          <Summary state="done" label={t.thought} open={open}>
            <ThoughtPeek
              title={t.thinkingLabel}
              text={t.thinking}
              expandLabel={t.thinkingLabel}
              collapseLabel="—"
              defaultOpen
            />
          </Summary>
          <Reply>
            <Answer source={t.answerShort} />
          </Reply>
        </Turn>
      </ChatDemo>
    </ShellDemo>
  )
}

/** Normal density, opened: step rows and «thought for N s» marks, no reasoning text. */
export const Normal: Story = { render: () => <Opened density="normal" /> }
/** «With reasoning»: the model's own words between the steps, in quiet blocks. */
export const Thinking: Story = { render: () => <Opened density="thinking" /> }
/** Verbose: each row opens what the step took and gave; the tool's id beside it. */
export const Verbose: Story = { render: () => <Opened density="verbose" /> }
/** A turn with reasoning and no steps: «Thought for 6 s», opened to the text. */
export const ThoughtOnly: Story = { render: () => <ReasoningOnly open /> }
