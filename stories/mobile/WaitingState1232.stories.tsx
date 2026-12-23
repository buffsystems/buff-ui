import type { Meta, StoryObj } from '@storybook/react-vite'
import { View } from 'react-native'
import { useTheme } from '../../src/native/index.ts'
import { SessionsScreen } from '../../src/native/screens/buffcode/index.ts'
import { StartDrawerPart, type StartRecent } from '../../src/native/screens/sidebar-start.tsx'
import type { BcSession } from '../../src/shared/chat-model.ts'
import { machine, projects, sessions } from './fixtures-buffcode.ts'
import { withPhone } from './PhoneFrame.tsx'

/**
 * #1232: which chat works by itself and which one waits for the person — in a project's list, in
 * an automation's row and in the start drawer. The rows stand side by side: waits, works, waits
 * for its background task, done.
 */
const meta = {
  title: 'Mobile/BuffCode/Waiting for the person 1232',
  decorators: [withPhone],
  parameters: { layout: 'centered' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const row = (id: string, title: string, more: Partial<BcSession> = {}): BcSession => ({
  id,
  projectId: 'billing',
  title,
  origin: 'phone',
  when: '5 мин назад',
  group: 'today',
  ...more,
})
const run = { automation: 'bills', title: 'Проверка счетов за день' }

const list: BcSession[] = [
  row('w1', 'Экспорт отчётов в PDF', { running: true, attention: 1, backgroundTasks: 2 }),
  row('w2', 'Починить миграцию 0042', { running: true }),
  row('w3', 'Кнопка отзыва на странице заказа', {
    running: true,
    attention: 1,
    imported: 'Claude Code',
  }),
  row('w4', 'Ждать конца CI', { background: true, backgroundTasks: 1 }),
  row('w5', 'Проверка счетов за день', { when: 'сегодня, 09:00', running: true, run }),
  row('w6', 'Проверка счетов за день', {
    when: 'вчера, 09:00',
    running: true,
    attention: 1,
    run,
  }),
  ...sessions.slice(2),
]

export const ProjectList: Story = {
  render: () => (
    <SessionsScreen
      install={machine}
      status={{ kind: 'online' }}
      project={projects[0]}
      sessions={list}
      onMore={() => {}}
    />
  ),
}

const recent = (id: string, title: string, more: Partial<StartRecent> = {}): StartRecent => ({
  id,
  title,
  when: '14:02',
  place: 'MacBook Pro',
  installId: 'mac',
  projectId: 'billing',
  ...more,
})

function Drawer() {
  const theme = useTheme()
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <StartDrawerPart
        signedIn
        recents={[
          recent('w1', 'Экспорт отчётов в PDF', { running: true, attention: true }),
          recent('w2', 'Починить миграцию 0042', { running: true }),
          recent('w4', 'Ждать конца CI', { background: true, backgroundTasks: 1 }),
          recent('w7', 'Рефакторинг InvoiceBuilder'),
        ]}
      />
    </View>
  )
}
export const StartDrawer: Story = { render: () => <Drawer /> }
