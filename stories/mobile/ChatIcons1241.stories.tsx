import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { View } from 'react-native'
import { ChatIconFilterSheet, ChatIconSheet, SidebarDrawer } from '../../src/native/index.ts'
import {
  SessionActionsSheet,
  SessionScreen,
  SessionsScreen,
  ViewMenu,
} from '../../src/native/screens/buffcode/index.ts'
import type { DrawerChat } from '../../src/native/screens/sidebar-machine.tsx'
import { usedChatIcons, type ChatIcon, type ChatsView } from '../../src/shared/sidebar/menu.ts'
import { NOW, PROJECTS } from '../sidebar/fixtures.ts'
import { MARKED, RECENT_ICONS } from '../sidebar/icons-1241.ts'
import { chatIconChoices } from '../../src/shared/sidebar/icon-choices.ts'
import { base } from './BuffCodeSession.stories.tsx'
import { machine, projects, sessions } from './fixtures-buffcode.ts'
import { installs } from './fixtures.ts'
import { withPhone } from './PhoneFrame.tsx'

/**
 * #1241 on the phone: the pinned over the projects, a chat's own icon in the drawer, on a
 * project's page and over the chat, the choice of the icon and the search by it as sheets.
 */
const meta = {
  title: 'Mobile/Navigation/Chat icons 1241',
  decorators: [withPhone],
  parameters: { layout: 'centered' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const laptop = installs.find((i) => i.name === 'MacBook Pro') ?? installs[0]!
const autumn: ChatIcon = { type: 'emoji', emoji: '🍂' }
const chats: DrawerChat[] = MARKED.filter((c) => !c.scheduled).map(
  ({ project, scheduled: _, ...c }) => ({ ...c, projectId: project ?? 'home' }),
)

function Drawer({ view, iconFilter }: { view: ChatsView; iconFilter?: string }) {
  return (
    <SidebarDrawer
      installs={installs}
      currentId={laptop.id}
      content={{
        kind: 'machine',
        surface: 'phone-window',
        view,
        now: NOW,
        expanded: 'site',
        selectedChat: 'c1',
        projects: PROJECTS.map((p) => ({
          ...p,
          chats: chats.filter((c) => c.projectId === p.id),
        })),
        chats,
        ...(iconFilter ? { iconFilter } : {}),
      }}
      onHome={() => {}}
      onSettings={() => {}}
      onAddInstall={() => {}}
      onNewProject={() => {}}
    />
  )
}

export const DrawerProjects: Story = { render: () => <Drawer view="projects" /> }
export const DrawerRecents: Story = { render: () => <Drawer view="recents" /> }
export const DrawerFiltered: Story = {
  render: () => <Drawer view="projects" iconFilter="emoji:🚀" />,
}
export const Filter: Story = {
  render: () => (
    <View style={{ flex: 1 }}>
      <Drawer view="projects" />
      <ChatIconFilterSheet used={usedChatIcons(chats)} value={null} />
    </View>
  ),
}

const list = sessions.map((s, i) => ({
  ...s,
  ...(i === 0 ? { icon: { type: 'emoji', emoji: '🔥' } as const } : {}),
  ...(i === 1
    ? { icon: { type: 'lucide', name: 'Database', color: 'green' } as const, unread: 2 }
    : {}),
  ...(i === 2 ? { pinned: true, icon: { type: 'emoji', emoji: '🚀' } as const } : {}),
}))
const page = (
  <SessionsScreen
    install={machine}
    status={{ kind: 'online' }}
    project={projects[0]}
    sessions={list}
    marked={list.filter((s) => s.icon)}
    onMore={() => {}}
    onNew={() => {}}
    onBack={() => {}}
  />
)
export const ProjectPage: Story = { render: () => page }
/** #1257: the chat's own «…» offers its icon too. */
export const ChatMenu: Story = {
  render: () => (
    <View style={{ flex: 1 }}>
      <SessionScreen {...base} session={{ ...base.session, icon: autumn }} />
      <ViewMenu
        onUsage={() => {}}
        onDetails={() => {}}
        onCompact={() => {}}
        onUndo={() => {}}
        onRename={() => {}}
        onIcon={() => {}}
        onShare={() => {}}
        onExport={() => {}}
        onNotices={() => {}}
      />
    </View>
  ),
}
/** «…» of a chat, and a finger held on it in the drawer. */
export const Actions: Story = {
  render: () => (
    <View style={{ flex: 1 }}>
      {page}
      <SessionActionsSheet
        session={list[0]!}
        onRename={() => {}}
        onPin={() => {}}
        onIcon={() => {}}
        onMove={() => {}}
        onExport={() => {}}
        onArchive={() => {}}
      />
    </View>
  ),
}

function Pick({ start }: { start: ChatIcon }) {
  const [icon, setIcon] = useState<ChatIcon | undefined>(start)
  return (
    <View style={{ flex: 1 }}>
      <SessionScreen {...base} session={{ ...base.session, icon }} />
      <ChatIconSheet
        value={icon}
        choices={chatIconChoices('ru')}
        recent={RECENT_ICONS}
        onPick={setIcon}
      />
    </View>
  )
}
export const PickEmoji: Story = { render: () => <Pick start={autumn} /> }
export const PickIcon: Story = {
  render: () => <Pick start={{ type: 'lucide', name: 'Rocket', color: 'purple' }} />,
}
/** The chat itself: the icon before its name. */
export const ChatHead: Story = {
  render: () => <SessionScreen {...base} session={{ ...base.session, icon: autumn }} />,
}
