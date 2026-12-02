import type { Meta, StoryObj } from '@storybook/react-vite'
import { HomeScreen, SidebarDrawer, type SidebarContent } from '../../src/native/index.ts'
import { CabinetShell } from '../../src/native/screens/cabinet/index.ts'
import { SECTION_ICON, type SectionId } from '../../src/native/screens/cabinet/model.ts'
import { attention, installs } from './fixtures.ts'
import { shell } from './fixtures-cabinet.ts'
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

// A machine's drawer — the one sidebar of #1066 — has stories of its own: «Sidebar 1066».

/** The drawer's name (to the start screen) and footer rows (settings, add an install). */
const footer = { onHome() {}, onSettings() {}, onAddInstall() {} }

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
        {...footer}
      />
    </>
  ),
  globals: { locale: 'en' },
}
