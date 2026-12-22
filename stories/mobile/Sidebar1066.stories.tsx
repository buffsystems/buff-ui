import type { Meta, StoryObj } from '@storybook/react-vite'
import { View } from 'react-native'
import {
  InstallSwitcherSheet,
  Row,
  RowGroup,
  Sheet,
  SidebarDrawer,
  type Install,
} from '../../src/native/index.ts'
import { SessionScreen } from '../../src/native/screens/buffcode/index.ts'
import type { DrawerChat, MachineDrawerContent } from '../../src/native/screens/sidebar-machine.tsx'
import type { ChatsView } from '../../src/shared/sidebar/menu.ts'
import { AUTOMATION_NOTES, CHATS, NOW, PROJECTS, WORDS as w } from '../sidebar/fixtures.ts'
import { base } from './BuffCodeSession.stories.tsx'
import { installs } from './fixtures.ts'
import { withPhone } from './PhoneFrame.tsx'

/**
 * The one sidebar (#1066) on the phone — the real drawer, from the same model and the same
 * fixtures as the web's and the window's stories («Sidebar/Web and window»). The Buff Code mark
 * opens a new chat in the current pairing; under it the pairing itself, its state in words and
 * in colour — a press changes the computer; then the one menu, the view of the chats, and the
 * lists. Under the mark the whole drawer scrolls as one; the cloud's account plate stays at the
 * foot.
 */
const meta = {
  title: 'Mobile/Navigation/Sidebar 1066',
  decorators: [withPhone],
  parameters: { layout: 'centered' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const chat = (c: (typeof CHATS)[number]): DrawerChat => ({
  id: c.id,
  title: c.title,
  projectId: c.project ?? 'home',
  changedAt: c.changedAt,
  ...(c.state ? { state: c.state } : {}),
  ...(c.backgroundTasks ? { backgroundTasks: c.backgroundTasks } : {}),
  ...(c.pinned ? { pinned: true } : {}),
  ...(c.run ? { run: c.run } : {}),
})

const content = (
  surface: MachineDrawerContent['surface'],
  view: ChatsView,
  runsOpen?: readonly string[],
): { kind: 'machine' } & MachineDrawerContent => ({
  kind: 'machine',
  surface,
  view,
  runNotes: AUTOMATION_NOTES,
  ...(runsOpen ? { runsOpen } : {}),
  now: NOW,
  expanded: 'site',
  selectedChat: 'c1',
  projects: PROJECTS.map((project) => ({
    id: project.id,
    name: project.name,
    chats: CHATS.filter((c) => c.project === project.id).map(chat),
  })),
  chats: CHATS.filter((c) => !c.scheduled).map(chat),
  moreChats: view === 'recents',
  scheduled: CHATS.filter((c) => c.scheduled).map((c) => ({
    id: c.id,
    title: c.title,
    when: c.id === 'c6' ? 'Ежедневно в 09:00' : 'По пятницам в 18:00',
    ...(c.state ? { state: c.state } : {}),
  })),
  ...(surface === 'phone-web'
    ? {
        account: {
          name: w.account,
          usage: { label: w.usage, value: 0.82, figure: '82 %', tone: 'warn' },
        },
      }
    : {}),
})

const laptop: Install = installs.find((i) => i.name === 'MacBook Pro') ?? installs[0]!
const cloud: Install = { ...laptop, id: 'cloud', name: w.pairingCloud }
const footer = {
  onHome() {},
  onSettings() {},
  onUsage() {},
  onAddInstall() {},
  onRemoveProject() {},
  onNewProject() {},
}

function Drawer({
  surface,
  view,
  status,
  runsOpen,
}: {
  surface: MachineDrawerContent['surface']
  view: ChatsView
  status?: Install['status']
  runsOpen?: readonly string[]
}) {
  const current = { ...(surface === 'phone-web' ? cloud : laptop), ...(status ? { status } : {}) }
  return (
    <View style={{ flex: 1 }}>
      <SessionScreen {...base} />
      <SidebarDrawer
        installs={[current, ...installs.filter((i) => i.id !== current.id)]}
        currentId={current.id}
        content={content(surface, view, runsOpen)}
        {...footer}
      />
    </View>
  )
}

/** Paired with a computer's Buff Code: the phone and the settings are the computer's pages. */
export const ComputerProjects: Story = {
  render: () => <Drawer surface="phone-window" view="projects" />,
}
export const ComputerRecents: Story = {
  render: () => <Drawer surface="phone-window" view="recents" />,
}
/** Paired with the cloud: its results and files, and the account's plate with the limits. */
export const CloudProjects: Story = { render: () => <Drawer surface="phone-web" view="projects" /> }
export const CloudRecents: Story = { render: () => <Drawer surface="phone-web" view="recents" /> }
/** The computer is out of reach: its state in red, in words and in colour. */
export const ComputerOffline: Story = {
  render: () => (
    <Drawer surface="phone-window" view="projects" status={{ kind: 'offline', since: '14:20' }} />
  ),
}
/** The computer is there but its Buff Code is not running: amber. */
export const ComputerServiceDown: Story = {
  render: () => <Drawer surface="phone-window" view="projects" status={{ kind: 'serviceDown' }} />,
}
/** A press on the pairing: the computers and the cloud, each with its state, and «Подключить». */
export const SwitchComputer: Story = {
  render: () => (
    <View style={{ flex: 1 }}>
      <Drawer surface="phone-window" view="projects" />
      <InstallSwitcherSheet installs={installs} currentId={laptop.id} />
    </View>
  ),
}
/** «⋯» of a project: «Подробнее» leads to the project's page, «Удалить» removes it. */
export const ProjectActions: Story = {
  render: () => (
    <View style={{ flex: 1 }}>
      <Drawer surface="phone-window" view="projects" />
      <Sheet title="Квартальный отчёт">
        <RowGroup>
          <Row icon="info" title={w.details} onPress={() => {}} />
          <Row icon="trash" title={w.remove} destructive onPress={() => {}} />
        </RowGroup>
      </Sheet>
    </View>
  ),
}

/**
 * #1100: the runs of an automation fold into one row, standing at the newest run's day; a press
 * opens the newest run, the chevron unfolds them all. A deleted automation keeps its runs' row.
 */
export const AutomationRuns: Story = {
  render: () => <Drawer surface="phone-window" view="recents" />,
}
/** #1100, unfolded: the runs by when they started, then «Все запуски». */
export const AutomationRunsOpen: Story = {
  render: () => <Drawer surface="phone-window" view="recents" runsOpen={['mail', 'rivals']} />,
}
/** #1100, in a project: an automation of the project folds the same way. */
export const AutomationRunsInProject: Story = {
  render: () => <Drawer surface="phone-web" view="projects" runsOpen={['orders']} />,
}
