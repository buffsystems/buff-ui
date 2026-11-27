import type { Meta, StoryObj } from '@storybook/react-vite'
import { appFrame, useChatWords } from './frame.tsx'
import { ShellDemo, type ShellDemoProps } from './ShellDemo.tsx'

/**
 * The side panel with the chat's files and a file shown in place. Beside the chat on a
 * desktop and a landscape tablet, over it in portrait, a page with «back» on a phone.
 */
const meta = {
  title: 'Chat/Files',
  component: ShellDemo,
  decorators: [appFrame],
  parameters: { layout: 'fullscreen' },
  args: { panelOpen: true, sidebarOpen: false },
} satisfies Meta<typeof ShellDemo>

export default meta
type Story = StoryObj<typeof meta>

function Titled(props: ShellDemoProps) {
  return <ShellDemo title={useChatWords().chatTitle} {...props} />
}
const story = (panel: NonNullable<ShellDemoProps['panel']>): Story => ({
  args: { panel },
  render: (args) => <Titled {...args} />,
})

/** The folder's listing: sizes and dates, an open folder, the file on show, a long name. */
export const Listing: Story = story('files')
/** A file's name as a field (rename; a new folder starts the same way). */
export const RenamingFile: Story = story('renaming')
/** The listing on its way. */
export const Loading: Story = story('loading')
/** A text file as it is. */
export const PreviewText: Story = story('text')
export const PreviewImage: Story = story('image')
/** A page the agent made, in a frame that cannot reach the app. */
export const PreviewPage: Story = story('page')
/** A file that is not drawn in place, on its way down. */
export const PreviewDownload: Story = story('big')
