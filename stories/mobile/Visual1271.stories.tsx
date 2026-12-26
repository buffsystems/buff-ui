// A visual in an answer on the phone (#1271): the place says it is being prepared, then that it is
// written; a tall one is shown whole and the chat scrolls. An iframe stands for the app's web view.
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useEffect, useRef } from 'react'
import {
  NativePluginsProvider,
  type NativePluginFrameViewProps,
  type NativePluginsHost,
} from '../../src/native/index.ts'
import { SessionScreen } from '../../src/native/screens/buffcode/index.ts'
import { VISUAL_STARTED, VISUAL_VIEW, VISUAL_WHOLE, VISUAL_WRITING } from '../visual-sample.ts'
import { base } from './BuffCodeSession.stories.tsx'
import { withPhone } from './PhoneFrame.tsx'

const meta = {
  title: 'Mobile/BuffCode/Visual1271',
  decorators: [withPhone],
  parameters: { layout: 'centered' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

function StoryFrame({ html, height, scrolls, title, onMessage, bind }: NativePluginFrameViewProps) {
  const frame = useRef<HTMLIFrameElement>(null)
  const live = useRef({ onMessage, bind })
  live.current = { onMessage, bind }
  useEffect(() => {
    live.current.bind((json) => frame.current?.contentWindow?.postMessage(JSON.parse(json), '*'))
    const listen = (event: MessageEvent) => {
      if (event.source === frame.current?.contentWindow)
        live.current.onMessage(JSON.stringify(event.data))
    }
    window.addEventListener('message', listen)
    return () => window.removeEventListener('message', listen)
  }, [])
  return (
    <iframe
      ref={frame}
      title={title}
      srcDoc={html}
      sandbox="allow-scripts"
      scrolling={scrolls ? 'yes' : 'no'}
      style={{ height, border: 0, width: '100%' }}
    />
  )
}

const host: NativePluginsHost = {
  blocks: { visual: { id: 'visual', version: '1', name: 'Visual' } },
  view: () => Promise.resolve(VISUAL_VIEW),
  sendMessage: () => {},
  Frame: StoryFrame,
}
const show = (markdown: string, streaming = false) => (
  <NativePluginsProvider host={host}>
    <SessionScreen
      {...base}
      running={streaming}
      items={[
        { kind: 'user', id: 'u1', text: 'Make a calculator', when: '14:02' },
        { kind: 'assistant', id: 'a1', markdown, ...(streaming ? { streaming: true } : {}) },
      ]}
    />
  </NativePluginsProvider>
)

export const Preparing: Story = { render: () => show(VISUAL_STARTED, true) }
export const Writing: Story = { render: () => show(VISUAL_WRITING, true) }
export const Whole: Story = { render: () => show(VISUAL_WHOLE) }
