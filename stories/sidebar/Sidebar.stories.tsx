import type { Meta, StoryObj } from '@storybook/react-vite'
import { appFrame } from '../chat/frame.tsx'
import { SidebarDemo } from './SidebarDemo.tsx'

/**
 * The one sidebar (#1066) on the web and in the desktop window, drawn from the shared model
 * (`shared/sidebar/menu.ts`) — the phone's stories («Mobile/Navigation/Sidebar 1066») draw the
 * same model and the same fixtures. The Buff Code mark at the top opens a new chat; the menu has
 * one order everywhere; the chats are shown as projects over the list, or as the list alone.
 */
const meta = {
  title: 'Sidebar/Web and window',
  decorators: [appFrame],
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

/** The web: the cloud's pages, the projects over the chats, the account pinned to the foot. */
export const WebProjects: Story = { render: () => <SidebarDemo surface="web" view="projects" /> }
/** The web, «Недавние»: the list alone — pinned, scheduled, then by day — with «Показать ещё». */
export const WebRecents: Story = { render: () => <SidebarDemo surface="web" view="recents" /> }
/** The window: the computer's pages (the phone, the settings); no account plate. */
export const WindowProjects: Story = {
  render: () => <SidebarDemo surface="window" view="projects" />,
}
export const WindowRecents: Story = {
  render: () => <SidebarDemo surface="window" view="recents" />,
}
/** Folded: the mark, «развернуть» and every page as an icon. */
export const Collapsed: Story = {
  render: () => <SidebarDemo surface="window" view="projects" open={false} />,
}
/** «⋯» of a project, open: «Подробнее» leads to the project's page, «Удалить» removes it. */
export const ProjectMenu: Story = {
  render: () => <SidebarDemo surface="web" view="projects" menuOf="report" />,
}

/**
 * #1100: the runs of an automation fold into one row in «Недавние», standing at the newest run's
 * day: the row opens the newest run, the chevron unfolds them all. A deleted automation keeps its
 * runs' row; «Запланированные» stays the automations to come.
 */
export const AutomationRuns: Story = {
  render: () => <SidebarDemo surface="window" view="recents" />,
}
/** #1100, unfolded: the runs by when they started; «Все запуски» leads to the automation's history. */
export const AutomationRunsOpen: Story = {
  render: () => <SidebarDemo surface="window" view="recents" runsOpen={['mail', 'rivals']} />,
}
/** #1100, in a project: the runs of an automation of the project fold the same way. */
export const AutomationRunsInProject: Story = {
  render: () => <SidebarDemo surface="web" view="projects" runsOpen={['orders']} />,
}
