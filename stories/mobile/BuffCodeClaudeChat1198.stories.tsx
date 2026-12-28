import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  SessionScreen,
  SessionsScreen,
  type SessionScreenProps,
  type TimelineItem,
} from '../../src/native/screens/buffcode/index.ts'
import { base } from './BuffCodeSession.stories.tsx'
import { machine, projects, sessions } from './fixtures-buffcode.ts'
import { withPhone } from './PhoneFrame.tsx'

/**
 * A chat started in Claude Code, on the phone (autonomous-dev/cloud-front#1198). The phone follows
 * it as Claude Code writes it — the new turns arrive by themselves — and it is continued only
 * there. Where the composer was stands a note that says so and offers a branch or a new chat; the
 * person may close it, and one line stays. While Claude Code works, the chat shows «Working» the
 * same way a chat of Buff Code does: the line under the timeline and the mark in the list.
 */
const meta = {
  title: 'Mobile/BuffCode/Claude chat 1198',
  decorators: [withPhone],
  parameters: { layout: 'centered' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const noop = () => undefined
const done: TimelineItem[] = [
  { kind: 'user', id: 'u1', text: 'Почему падает сборка на CI?', when: '13:34' },
  {
    kind: 'assistant',
    id: 'a1',
    markdown:
      'Сборка падает на шаге миграций: в CI нет переменной `DATABASE_URL`. Добавил её в workflow и перезапустил — прошло.',
  },
]
/** The person typed on in Claude Code: the new turn came by itself and is on its way. */
const working: TimelineItem[] = [
  ...done,
  { kind: 'user', id: 'u2', text: 'Добавь проверку миграций в pre-commit', when: '13:41' },
  {
    kind: 'activity',
    id: 'u2:activity',
    state: 'running',
    line: 'Работает',
    doing: 'Смотрю, как устроены хуки в репозитории.',
    progress: { steps: '2 шага', latest: 'Читает файл' },
    rows: [
      {
        kind: 'step',
        id: 't1',
        icon: 'read',
        verb: 'Читает файл',
        target: '.pre-commit-config.yaml',
        status: 'running',
      },
    ],
  },
]
const chat: SessionScreenProps = {
  ...base,
  session: { ...base.session, title: 'Сборка на CI', origin: 'window', imported: 'Claude Code' },
  items: done,
  running: false,
  model: 'Claude Opus',
  onBranchMessage: noop,
}
const note = { onHide: noop, onBranch: noop, onNewChat: noop }

/** The note in place of the composer: why there is nothing to type into, and the two ways on. */
export const Note: Story = {
  render: () => <SessionScreen {...chat} claudeChat={note} />,
}

/** The note closed: one line, the same two actions as icons. */
export const NoteHidden: Story = {
  render: () => <SessionScreen {...chat} claudeChat={{ ...note, hidden: true }} />,
}

/** Claude Code works on a turn typed there: «Working» with its timer; nothing here stops it. */
export const Working: Story = {
  render: () => (
    <SessionScreen
      {...chat}
      items={working}
      running
      working={{ since: Date.now() - 42_000 }}
      claudeChat={note}
    />
  ),
}

/** The same with the note closed: the timeline has the room. */
export const WorkingNoteHidden: Story = {
  render: () => (
    <SessionScreen
      {...chat}
      items={working}
      running
      working={{ since: Date.now() - 42_000 }}
      claudeChat={{ ...note, hidden: true }}
    />
  ),
}

/** The branch is being made: its button waits. */
export const Branching: Story = {
  render: () => <SessionScreen {...chat} claudeChat={{ ...note, branching: true }} />,
}

/** The list of chats: the one Claude Code works in is marked as working, as any other. */
export const InTheList: Story = {
  render: () => (
    <SessionsScreen
      install={machine}
      status={{ kind: 'online' }}
      project={projects[0]}
      sessions={[
        {
          id: 'c1',
          projectId: 'billing',
          title: 'Сборка на CI',
          origin: 'window',
          imported: 'Claude Code',
          when: 'сейчас',
          group: 'today',
          running: true,
        },
        ...sessions.slice(1, 4),
      ]}
    />
  ),
}
