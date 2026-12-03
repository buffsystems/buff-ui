import type { Meta, StoryObj } from '@storybook/react-vite'
import { SessionScreen } from '../../src/native/screens/buffcode/index.ts'
import { clock } from '../../src/shared/chat/index.ts'
import { captionChat } from '../chat/caption-chat.ts'
import { itemsOf } from './chat-items.ts'
import { base } from './BuffCodeSession.stories.tsx'
import { withPhone } from './PhoneFrame.tsx'

/**
 * A chat where the model worked in silence (#1072), on the phone: the same records and fold as
 * «Chat/Thought captions» — a short thought of a silent round is a quiet caption over its actions.
 */
const meta = {
  title: 'Mobile/BuffCode/ThoughtCaptions',
  decorators: [withPhone],
  parameters: { layout: 'centered' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

function Captions({ upTo }: { upTo?: number }) {
  const chat = captionChat(upTo)
  return (
    <SessionScreen
      {...base}
      session={{ ...base.session, title: 'Поддержка DeepSeek v4.1 flash в maya и strata' }}
      running={chat.running}
      {...(chat.running ? { working: { elapsed: clock(chat.now) } } : {})}
      items={itemsOf(chat)}
    />
  )
}

export const Running: Story = { render: () => <Captions upTo={28} /> }
export const Finished: Story = { render: () => <Captions /> }
