import type { Meta, StoryObj } from '@storybook/react-vite'
import { HomeScreen, SidebarDrawer, type SidebarContent } from '../../src/native/index.ts'
import { CabinetShell } from '../../src/native/screens/cabinet/index.ts'
import { SECTION_ICON, type SectionId } from '../../src/native/screens/cabinet/model.ts'
import { SessionScreen } from '../../src/native/screens/buffcode/index.ts'
import { attention, installs } from './fixtures.ts'
import { shell } from './fixtures-cabinet.ts'
import { machine, projects, sessions } from './fixtures-buffcode.ts'
import { base } from './BuffCodeSession.stories.tsx'
import { withPhone } from './PhoneFrame.tsx'

/**
 * The navigation drawer (owner's review of #629): installs, then the current install's
 * sections or projects and sessions, then the app rows. Opened from the hamburger in any
 * top bar; the bottom tab bar keeps quick switching inside a cabinet install.
 */
const meta = {
  title: 'Mobile/Navigation/Sidebar',
  decorators: [withPhone],
  parameters: { layout: 'centered' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const SECTIONS: SectionId[] = ['dev', 'ask', 'research', 'review', 'knowledge', 'audits', 'repos']
const LABELS: Record<SectionId, string> = {
  dev: 'Разработка',
  ask: 'Спросить',
  research: 'Глубокое исследование',
  review: 'Ревью',
  knowledge: 'База знаний',
  audits: 'Аудиты',
  repos: 'Репозитории',
}

const cabinet: SidebarContent = {
  kind: 'cabinet',
  selected: 'dev',
  sections: SECTIONS.map((id) => ({
    id,
    label: LABELS[id],
    icon: SECTION_ICON[id],
    badge: shell.badges?.[id],
  })),
}

const machineContent: SidebarContent = {
  kind: 'machine',
  selectedSession: sessions[0].id,
  totalSessions: 12,
  // #952: the project the drawer was opened from is open; the other opens by a tap.
  expanded: projects[0].id,
  projects: projects.slice(0, 2).map((p, i) => ({
    id: p.id,
    name: p.name,
    total: i === 0 ? 8 : 2,
    sessions: (i === 0 ? sessions.slice(0, 3) : sessions.slice(3, 5)).map((s) => ({
      id: s.id,
      title: s.title,
      running: s.running,
      attention: (s.attention ?? 0) > 0,
    })),
  })),
}

/** Recents (#922): the machine's sessions in one list, the running and the waiting first, each dated. */
const recentsContent: SidebarContent = {
  kind: 'machine',
  selectedSession: sessions[1].id,
  totalSessions: 12,
  projects: projects.slice(0, 2).map((p) => ({ id: p.id, name: p.name, sessions: [] })),
  recents: sessions.slice(0, 5).map((s, i) => ({
    id: s.id,
    projectId: projects[i % 2].id,
    title: s.title,
    when: ['17:32', '16:05', '12 нояб.', '3 нояб.', '12 окт. 2025 г.'][i],
    running: i === 0,
    attention: i === 1,
  })),
}

/** The drawer's footer rows (home, notifications, settings, add an install). */
const footer = { onHome() {}, onNotifications() {}, onSettings() {}, onAddInstall() {} }

/** Over a cabinet section: the install's seven sections with their badges. */
export const OverCabinet: Story = {
  render: () => (
    <>
      <CabinetShell shell={shell} section="dev">
        <HomeScreen installs={installs} attention={attention} />
      </CabinetShell>
      <SidebarDrawer
        installs={installs}
        currentId="acme"
        content={cabinet}
        user="Анна Громова"
        notifications={4}
        {...footer}
      />
    </>
  ),
}

/** Over a Buff Code session: the machine's projects with their recent sessions. */
export const OverBuffCode: Story = {
  render: () => (
    <>
      <SessionScreen {...base} />
      <SidebarDrawer
        installs={installs}
        currentId={machine.id}
        content={machineContent}
        user="Анна Громова"
        notifications={1}
        {...footer}
      />
    </>
  ),
}

/**
 * Projects as a tree (#952): all closed until tapped — a tap opens a project's latest sessions,
 * a second tap goes to the page of its sessions; a project may have none, or still be loading.
 */
export const ProjectsClosed: Story = {
  render: () => (
    <>
      <SessionScreen {...base} />
      <SidebarDrawer
        installs={installs}
        currentId={machine.id}
        content={{
          ...machineContent,
          expanded: undefined,
          selectedSession: undefined,
          projects: [
            ...machineContent.projects,
            { id: 'empty', name: 'landing', total: 0, sessions: [] },
            { id: 'coming', name: 'docs', total: 3, sessions: [], loading: true },
          ],
        }}
        user="Анна Громова"
        {...footer}
      />
    </>
  ),
}

/** Recents (#922): under the projects, the machine's sessions newest first — no projects, a date each. */
export const Recents: Story = {
  render: () => (
    <>
      <SessionScreen {...base} />
      <SidebarDrawer
        installs={installs}
        currentId={machine.id}
        content={recentsContent}
        user="Анна Громова"
        {...footer}
      />
    </>
  ),
}

/** The current install is unavailable: the drawer says so under its content. */
/** The machine's Setup place is open (#891): one entry into the mode for the whole machine. */
export const OverSetup: Story = {
  render: () => (
    <>
      <SessionScreen {...base} />
      <SidebarDrawer
        installs={installs}
        currentId={machine.id}
        content={{ ...machineContent, selectedSession: undefined, place: 'setup' }}
        user="Анна Громова"
        notifications={1}
        {...footer}
      />
    </>
  ),
}
export const CurrentOffline: Story = {
  render: () => (
    <>
      <HomeScreen installs={installs} attention={attention} />
      <SidebarDrawer
        installs={installs}
        currentId="ce-office"
        content={cabinet}
        user="Анна Громова"
        {...footer}
      />
    </>
  ),
}

/** English. */
export const English: Story = {
  render: () => (
    <>
      <HomeScreen installs={installs} attention={attention} />
      <SidebarDrawer
        installs={installs}
        currentId="acme"
        content={cabinet}
        user="Anna Gromova"
        notifications={4}
        {...footer}
      />
    </>
  ),
  globals: { locale: 'en' },
}
