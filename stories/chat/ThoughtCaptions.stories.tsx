import type { Meta, StoryObj } from '@storybook/react-vite'
import { ChatHostProvider, TranscriptRows, useLocale } from '../../src/react/index.ts'
import { chatWords, foldChat } from '../../src/shared/chat/index.ts'
import { captionChat } from './caption-chat.ts'
import { appFrame } from './frame.tsx'
import { ShellDemo } from './ShellDemo.tsx'
import { ChatDemo, DemoComposer } from './TranscriptDemo.tsx'

/**
 * A chat where the model worked in silence (#1072): a round that said nothing shows its short
 * thought as a quiet caption over its actions, on the web and in the desktop window. The phone's
 * twin is «Mobile/BuffCode/ThoughtCaptions».
 */
const meta = {
  title: 'Chat/Thought captions',
  decorators: [appFrame],
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

function Captions({ upTo }: { upTo?: number }) {
  const locale = useLocale()
  const chat = captionChat(upTo)
  return (
    <ShellDemo>
      <ChatDemo dock={<DemoComposer />} title="Поддержка DeepSeek v4.1 flash в maya и strata">
        <ChatHostProvider host={{ t: chatWords(locale), locale }}>
          <TranscriptRows
            rows={foldChat(chat.messages, { running: chat.running, waiting: false })}
            density="normal"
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

/** At work: the latest caption stands over the running line. */
export const Running: Story = { render: () => <Captions upTo={28} /> }
/** Over: captions split the work into its parts; the answer follows. */
export const Finished: Story = { render: () => <Captions /> }
