import type { Meta, StoryObj } from '@storybook/react-vite'
import { SessionsScreen } from '../../src/native/screens/buffcode/index.ts'
import type { BcSession } from '../../src/shared/chat-model.ts'
import { SidebarDrawer, type Install } from '../../src/native/index.ts'
import { machine, projects, sessions } from './fixtures-buffcode.ts'
import type { DrawerChat } from '../../src/native/screens/sidebar-machine.tsx'
import { withPhone } from './PhoneFrame.tsx'

/** #1233: a project's chats say where answers came that the person has not seen. */
const meta = {
  title: 'Mobile/BuffCode/Unread 1233',
  decorators: [withPhone],
  parameters: { layout: 'centered' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const chat = (id: string, title: string, more: Partial<BcSession>): BcSession => ({
  id,
  projectId: 'billing',
  title,
  origin: 'phone',
  when: '5 мин назад',
  group: 'today',
  ...more,
})
const run = (id: string, more: Partial<BcSession>) =>
  chat(id, 'Проверка счетов за день', {
    run: { automation: 'bills', title: 'Проверка счетов за день' },
    ...more,
  })

const list: BcSession[] = [
  chat('u1', 'Экспорт отчётов в PDF', { unread: 1 }),
  chat('u2', 'Починить миграцию 0042', { running: true, when: '1 мин назад' }),
  chat('u3', 'Сверка платежей за ноябрь', { running: true, unread: 3, origin: 'window' }),
  chat('u4', 'Почему падает сборка', { background: true, backgroundTasks: 1, unread: 2 }),
  run('r1', { unread: 1, when: 'сегодня, 09:00' }),
  run('r2', { unread: 1, when: 'вчера, 09:00', group: 'yesterday' }),
  chat('u5', 'Перенос старых клиентов', { unread: 128, when: 'вчера, 18:12', group: 'yesterday' }),
  ...sessions.slice(3),
]

export const ProjectChats: Story = {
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

const NOW = Date.now()
const row = (
  id: string,
  title: string,
  minutes: number,
  more: Partial<DrawerChat>,
): DrawerChat => ({
  id,
  title,
  projectId: 'billing',
  changedAt: NOW - minutes * 60_000,
  ...more,
})

/** The drawer: the number is the state where only an answer waits, else it stands at the row's end. */
export const Drawer: Story = {
  render: () => (
    <SidebarDrawer
      installs={[machine as Install]}
      currentId={machine.id}
      onHome={() => {}}
      onSettings={() => {}}
      onAddInstall={() => {}}
      content={{
        kind: 'machine',
        surface: 'phone-window',
        view: 'recents',
        now: NOW,
        projects: [],
        chats: [
          row('d1', 'Экспорт отчётов в PDF', 5, { state: 'unread', unread: 1 }),
          row('d2', 'Сверка платежей за ноябрь', 6, { state: 'running', unread: 3 }),
          row('d3', 'Починить миграцию 0042', 7, { state: 'running' }),
          row('d4', 'Какой банк выбрать', 9, { state: 'waiting', unread: 2 }),
          row('d5', 'Перенос старых клиентов', 20, { state: 'unread', unread: 128 }),
          row('d6', 'Рефакторинг InvoiceBuilder', 30, { state: 'done' }),
        ],
      }}
    />
  ),
}
