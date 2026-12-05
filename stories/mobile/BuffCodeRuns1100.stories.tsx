import type { Meta, StoryObj } from '@storybook/react-vite'
import { RunCard, SessionScreen, SessionsScreen } from '../../src/native/screens/buffcode/index.ts'
import type { BcSession } from '../../src/shared/chat-model.ts'
import { base } from './BuffCodeSession.stories.tsx'
import { machine, projects, sessions } from './fixtures-buffcode.ts'
import { withPhone } from './PhoneFrame.tsx'

/**
 * #1100 on the phone: a project's page folds an automation's runs into one row, as the drawer
 * does; a run's chat opens with the head of the run.
 */
const meta = {
  title: 'Mobile/BuffCode/Automation runs 1100',
  decorators: [withPhone],
  parameters: { layout: 'centered' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const run = (
  id: string,
  when: string,
  group: BcSession['group'],
  more: Partial<BcSession> = {},
) => ({
  id,
  projectId: 'billing',
  title: 'Проверка счетов за день',
  origin: 'phone' as const,
  when,
  group,
  run: { automation: 'bills', title: 'Проверка счетов за день' },
  ...more,
})

const withRuns: BcSession[] = [
  run('r1', 'сегодня, 09:00', 'today', { running: true }),
  sessions[1]!,
  sessions[2]!,
  run('r2', 'вчера, 09:00', 'yesterday'),
  run('r3', '3 дек., 09:00', 'older'),
  ...sessions.slice(3),
]

/** A project's page: the runs of «Проверка счетов за день» are one row in the day of the newest. */
export const ProjectPage: Story = {
  render: () => (
    <SessionsScreen
      install={machine}
      status={{ kind: 'online' }}
      project={projects[0]}
      sessions={withRuns}
      onMore={() => {}}
    />
  ),
}

const runSession = { ...sessions[0]!, title: 'Утренний разбор почты' }

const head = (denied: string[] = []) => (
  <RunCard
    run={{
      title: 'Утренний разбор почты',
      when: 'сегодня, 09:00',
      note: 'Ежедневно в 09:00',
      denied,
    }}
    onPrevious={() => {}}
    onAllRuns={() => {}}
  />
)

/** A run's chat: the head over its first message. */
export const RunChatHead: Story = {
  render: () => <SessionScreen {...base} session={runSession} running={false} head={head()} />,
}
/** The run was refused access while nobody was there: the head says what. */
export const RunChatDenied: Story = {
  render: () => (
    <SessionScreen
      {...base}
      session={runSession}
      running={false}
      head={head([
        'Чтение ~/.config/mail/credentials — вне проекта',
        'Команда: curl -X POST https://api.example.com/archive',
      ])}
    />
  ),
}
