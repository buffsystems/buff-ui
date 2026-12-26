// A visual in an answer (#1271): its place says it is being prepared, then that it is written.
import type { Meta, StoryObj } from '@storybook/react-vite'
import { ChatPluginsProvider, Markdown, type ChatPluginsHost } from '../../src/react/index.ts'
import { VISUAL_STARTED, VISUAL_VIEW, VISUAL_WHOLE, VISUAL_WRITING } from '../visual-sample.ts'

const meta = { title: 'Chat/Visual1271' } satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const host: ChatPluginsHost = {
  blocks: { visual: { id: 'visual', version: '1', name: 'Visual' } },
  view: () => Promise.resolve(VISUAL_VIEW),
  locale: 'en',
  sendMessage: () => {},
}
const show = (source: string, streaming = false) => (
  <ChatPluginsProvider host={host}>
    <div style={{ maxWidth: 720, margin: '0 auto' }}>
      <Markdown source={source} streaming={streaming} textKey="msg" />
    </div>
  </ChatPluginsProvider>
)

export const Preparing: Story = { render: () => show(VISUAL_STARTED, true) }
export const Writing: Story = { render: () => show(VISUAL_WRITING, true) }
export const Whole: Story = { render: () => show(VISUAL_WHOLE) }
