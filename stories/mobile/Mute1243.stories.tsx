import type { Meta, StoryObj } from '@storybook/react-vite'
import { MuteSheet, SidebarDrawer, type Install, type MuteView } from '../../src/native/index.ts'
import {
  MachineSettingsScreen,
  SessionActionsSheet,
  SessionsScreen,
} from '../../src/native/screens/buffcode/index.ts'
import { machine, projects, sessions } from './fixtures-buffcode.ts'
import { withPhone } from './PhoneFrame.tsx'

/** #1243: notifications of a chat, a project or a computer turned off on this phone. */
const meta = {
  title: 'Mobile/BuffCode/Mute 1243',
  decorators: [withPhone],
  parameters: { layout: 'centered' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const online = { kind: 'online' } as const
const chat = sessions[0]!
const list = sessions.map((s, i) => (i === 1 ? { ...s, muted: true } : s))
const page = (
  <SessionsScreen
    install={machine}
    status={online}
    project={projects[0]!}
    sessions={list}
    onMore={() => {}}
  />
)
const ofProject: MuteView = { scope: 'project', name: projects[0]!.name, until: 'завтра, 8:00' }
const sheet = (mute: MuteView | null) => (
  <>
    {page}
    <MuteSheet target="chat" name={chat.title} mute={mute} morning="завтра, 8:00" />
  </>
)

export const ChatMenu: Story = {
  render: () => (
    <>
      {page}
      <SessionActionsSheet
        session={chat}
        onRename={() => {}}
        onMove={() => {}}
        onExport={() => {}}
        mute={ofProject}
        onNotices={() => {}}
        onArchive={() => {}}
      />
    </>
  ),
}
export const TurnOff: Story = { render: () => sheet(null) }
export const TurnedOff: Story = {
  render: () => sheet({ scope: 'chat', name: chat.title, until: '15:40' }),
}
export const OffForProject: Story = { render: () => sheet(ofProject) }

export const Computer: Story = {
  render: () => (
    <MachineSettingsScreen
      install={machine}
      status={online}
      pages={['memory', 'connections', 'plugins', 'import', 'setup']}
      mute={{ scope: 'machine', name: machine.name, until: '15:40' }}
      onNotices={() => {}}
      onApp={() => {}}
    />
  ),
}

const NOW = Date.now()
export const Drawer: Story = {
  render: () => (
    <SidebarDrawer
      installs={[{ ...machine, muted: true } as Install]}
      currentId={machine.id}
      onHome={() => {}}
      onSettings={() => {}}
      onAddInstall={() => {}}
      content={{
        kind: 'machine',
        surface: 'phone-window',
        view: 'projects',
        now: NOW,
        expanded: 'billing',
        projects: [
          {
            id: 'billing',
            name: 'billing',
            mute: { scope: 'project', name: 'billing' },
            chats: [
              {
                id: 'a',
                title: 'Экспорт отчётов в PDF',
                projectId: 'billing',
                changedAt: NOW - 3e5,
              },
              {
                id: 'b',
                title: 'Сверка платежей за ноябрь',
                projectId: 'billing',
                changedAt: NOW - 9e5,
                muted: true,
                unread: 3,
                state: 'running',
              },
            ],
          },
          { id: 'shop', name: 'shop', chats: [] },
        ],
        chats: [],
      }}
    />
  ),
}
