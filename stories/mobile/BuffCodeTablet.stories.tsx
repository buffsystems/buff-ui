import type { Meta, StoryObj } from '@storybook/react-vite'
import { SessionScreen, type SessionScreenProps } from '../../src/native/screens/buffcode/index.ts'
import { changes, files, machine, projects, sessions, timeline } from './fixtures-buffcode.ts'
import { withDevice } from './PhoneFrame.tsx'

/** A chat on a tablet (#972): not the phone's layout stretched. Each story is its own device. */
const meta = {
  title: 'Mobile/BuffCode/Tablet',
  parameters: { layout: 'centered' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const base: SessionScreenProps = {
  install: machine,
  status: { kind: 'online' },
  session: sessions[0],
  project: projects[0],
  items: timeline,
  changes,
  nodes: files,
}

/** Held upright: the chat keeps a reading width in the middle. */
export const Portrait: Story = {
  decorators: [withDevice('tablet')],
  render: () => <SessionScreen {...base} />,
}

/** On its side (FF-08): a file's list opens beside the transcript, not in its place. */
export const TwoPane: Story = {
  decorators: [withDevice('tabletWide')],
  render: () => <SessionScreen {...base} view="files" />,
}
