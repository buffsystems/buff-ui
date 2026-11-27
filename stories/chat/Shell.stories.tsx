import type { Meta, StoryObj } from '@storybook/react-vite'
import { appFrame, useChatWords } from './frame.tsx'
import { ShellDemo, type ShellDemoProps } from './ShellDemo.tsx'

/**
 * The app shell at rest and with its layers open. Resize the window (or run `make shots`) to
 * see each form factor: a docked sidebar on a desktop, an icon rail on a tablet, a drawer on a
 * phone; the panel beside the chat, over it, or as a page.
 */
const meta = {
  title: 'Chat/Shell',
  component: ShellDemo,
  decorators: [appFrame],
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof ShellDemo>

export default meta
type Story = StoryObj<typeof meta>

function Titled(props: ShellDemoProps) {
  return <ShellDemo title={useChatWords().chatTitle} {...props} />
}

/** A visitor: the same shell, the sidebar reduced to «new chat» and «sign in». */
export const SignedOut: Story = { args: { signedIn: false } }

/** Signed in, at rest. */
export const SignedIn: Story = { render: (args) => <Titled {...args} /> }

/** The sidebar collapsed to the rail on a desktop (a tablet rests like this; a phone has none). */
export const SidebarCollapsed: Story = {
  args: { sidebarOpen: false },
  render: (args) => <Titled {...args} />,
}

/** The sidebar opened: docked on a desktop, over the content on a tablet and a phone. */
export const SidebarOpen: Story = {
  args: { sidebarOpen: true },
  render: (args) => <Titled {...args} />,
}

/** The side panel: docked on a desktop and a landscape tablet, over the chat in portrait, a page on a phone. */
export const PanelOpen: Story = {
  args: { panelOpen: true, sidebarOpen: false },
  render: (args) => <Titled {...args} />,
}

/** Both wanted on a desktop: the sidebar keeps its place only while the chat keeps 560px. */
export const PanelAndSidebar: Story = {
  args: { panelOpen: true },
  render: (args) => <Titled {...args} />,
}
