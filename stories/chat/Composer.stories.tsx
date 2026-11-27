import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { ChevronDown, Plus } from 'lucide-react'
import {
  Chip,
  ChipRow,
  Composer,
  IconButton,
  QueueChips,
  SendButton,
  Tooltip,
} from '../../src/react/index.ts'
import type { SendMode } from '../../src/react/index.ts'
import { appFrame, useChatWords } from './frame.tsx'
import { ShellDemo } from './ShellDemo.tsx'

/**
 * The message box on the new-chat screen: centred under a greeting, the «+» menu at its start,
 * the model chip and the send button at its end, starter prompts under it.
 */
const meta = {
  title: 'Chat/Composer',
  component: Composer,
  decorators: [appFrame],
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Composer>

export default meta
type Story = StoryObj<typeof meta>

function Demo({ text = '', mode = 'send' as SendMode, signedIn = false, pending = false }) {
  const w = useChatWords()
  const [value, setValue] = useState(text)
  const label = mode === 'stop' ? w.stop : mode === 'queue' ? w.queue : w.send
  return (
    <ShellDemo signedIn={signedIn}>
      <div className="sb-home">
        <h1>{w.greeting}</h1>
        <p>{w.greetingLead}</p>
        {pending && (
          <QueueChips
            className="sb-composer"
            label={w.queued}
            note={w.waiting}
            items={[{ id: '1', text: w.draftLong }]}
            removeLabel={w.takeBack}
            onRemove={() => {}}
          />
        )}
        <Composer
          className={pending ? undefined : 'sb-composer'}
          value={value}
          onChange={setValue}
          onSubmit={() => {}}
          placeholder={w.ask}
          label={w.message}
          leading={
            <Tooltip content={w.attach}>
              <IconButton icon={Plus} aria-label={w.attach} size="sm" />
            </Tooltip>
          }
          trailing={
            <Chip onClick={() => {}}>
              {w.tierOptimal} <ChevronDown aria-hidden />
            </Chip>
          }
          send={
            <SendButton mode={mode} label={label} disabled={mode === 'send' && !value.trim()} />
          }
        />
        {!pending && !value && (
          <ChipRow className="sb-starters">
            {w.starters.map((s) => (
              <Chip key={s} onClick={() => setValue(s)}>
                {s}
              </Chip>
            ))}
          </ChipRow>
        )}
      </div>
    </ShellDemo>
  )
}

const args = {
  value: '',
  onChange: () => {},
  onSubmit: () => {},
  placeholder: '',
  label: '',
  send: null,
}

/** A visitor's first screen: the box works before any sign-in. */
export const Empty: Story = { args, render: () => <Demo /> }
/** A long draft: the box grows with it. */
export const Draft: Story = { args, render: () => <LongDraft /> }
/** The agent works and the box is empty: the button stops the run. */
export const Running: Story = { args, render: () => <Demo mode="stop" signedIn /> }
/** The agent works and there is text: it goes to the queue. */
export const Queue: Story = { args, render: () => <QueueDraft /> }

/** A message that waits for the machine: a row above a box that still takes text; ✕ hands it back. */
export const Pending: Story = { args, render: () => <Demo signedIn pending /> }

function LongDraft() {
  return <Demo text={useChatWords().draftLong} />
}
function QueueDraft() {
  return <Demo text={useChatWords().starters[1]} mode="queue" signedIn />
}
