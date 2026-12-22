import type { Meta, StoryObj } from '@storybook/react-vite'
import { View } from 'react-native'
import { BackgroundTasksSheet } from '../../src/native/screens/buffcode/background-tasks.tsx'
import { SessionScreen, SessionsScreen } from '../../src/native/screens/buffcode/index.ts'
import type { BackgroundTask } from '../../src/shared/chat-model.ts'
import { base } from './BuffCodeSession.stories.tsx'
import { machine, projects, sessions } from './fixtures-buffcode.ts'
import { withPhone } from './PhoneFrame.tsx'

/** How many background tasks a chat holds (#1226): in the lists, in the chat, and one by one. */
const meta = {
  title: 'Mobile/BuffCode/Background tasks 1226',
  decorators: [withPhone],
  parameters: { layout: 'centered' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const tasks: BackgroundTask[] = [
  {
    id: 't1',
    kind: 'command',
    title: 'Ждать конца CI библиотеки ui',
    started: Date.now() - 760_000,
  },
  {
    id: 't2',
    kind: 'agent',
    title: 'Проверить вёрстку отчёта на телефоне',
    started: Date.now() - 185_000,
    sessionID: 'ses_child_3',
  },
]
const chat = {
  ...base,
  items: base.items
    .filter((item) => item.kind !== 'background')
    .map((item) => (item.kind === 'assistant' ? { ...item, streaming: false } : item)),
  backgroundTasks: tasks,
}
const noop = () => {}

export const List: Story = {
  render: () => (
    <SessionsScreen
      install={machine}
      status={{ kind: 'online' }}
      project={projects[0]}
      sessions={sessions.map((s) => ({ ...s, attention: undefined }))}
      onMore={noop}
    />
  ),
}
/** The turn is over: the line says the agent goes on by itself. */
export const ChatWaits: Story = {
  render: () => <SessionScreen {...chat} running={false} background />,
}
/** The agent works, and two tasks go on beside it. */
export const ChatRuns: Story = { render: () => <SessionScreen {...chat} /> }
export const Opened: Story = {
  render: () => (
    <View style={{ flex: 1 }}>
      <SessionScreen {...chat} running={false} background />
      <BackgroundTasksSheet tasks={tasks} onOpen={noop} onStop={noop} onClose={noop} />
    </View>
  ),
}
