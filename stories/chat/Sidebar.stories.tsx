import type { Meta, StoryObj } from '@storybook/react-vite'
import { Folder, MessageSquare, Settings, SquarePen, SunMoon } from 'lucide-react'
import {
  CommandDialog,
  Dialog,
  DialogBody,
  Kbd,
  ShortcutList,
  UsageWindows,
  useLocale,
  type CommandItem,
} from '../../src/react/index.ts'
import { appFrame, useChatWords } from './frame.tsx'
import { ShellDemo, type ShellDemoProps } from './ShellDemo.tsx'
import { chatFixtures, projectFixtures } from './words.ts'

/**
 * The signed-in sidebar's lists and what opens from it: a row being renamed in place, the
 * search palette, the list of shortcuts, the usage windows. The rows' «…» shows under the
 * pointer or with focus, and always under a finger.
 */
const meta = {
  title: 'Chat/Sidebar',
  component: ShellDemo,
  decorators: [appFrame],
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof ShellDemo>

export default meta
type Story = StoryObj<typeof meta>

function Titled(props: ShellDemoProps) {
  return <ShellDemo title={useChatWords().chatTitle} {...props} />
}

/** The lists at rest: a project opened to its chats, pinned, dated groups, the state dots. */
export const Lists: Story = {
  args: { sidebarOpen: true },
  render: (args) => <Titled {...args} />,
}

/** A row turned into a field: Enter keeps the name, Escape drops the edit. */
export const Renaming: Story = {
  args: { sidebarOpen: true, renaming: true },
  render: (args) => <Titled {...args} />,
}

function Palette({ query }: { query: string }) {
  const w = useChatWords()
  const locale = useLocale()
  const chats = chatFixtures(locale)
  const actions: CommandItem[] = [
    {
      value: 'new',
      label: w.newChat,
      group: w.gActions,
      icon: <SquarePen />,
      hint: (
        <>
          <Kbd>Ctrl</Kbd> <Kbd>⇧</Kbd> <Kbd>O</Kbd>
        </>
      ),
    },
    { value: 'settings', label: w.settings, group: w.gActions, icon: <Settings /> },
    { value: 'theme', label: w.theme, group: w.gActions, icon: <SunMoon /> },
  ]
  const found: CommandItem[] = [
    ...chats.slice(0, 3).map((c) => ({
      value: c.id,
      label: c.title,
      group: w.gChats,
      icon: <MessageSquare />,
    })),
    {
      value: 'hit',
      label: chats[2]!.title,
      description: w.hitFragment,
      group: w.gMessages,
      icon: <MessageSquare />,
    },
    ...projectFixtures(locale).map((p) => ({
      value: p.id,
      label: p.name,
      group: w.gProjects,
      icon: <Folder />,
    })),
  ]
  return (
    <>
      <Titled />
      <CommandDialog
        open
        onOpenChange={() => {}}
        title={w.search}
        placeholder={w.searchPlace}
        query={query}
        onQueryChange={() => {}}
        filter={false}
        items={query ? found : [...actions, ...found.slice(0, 3)]}
        onSelect={() => {}}
      />
    </>
  )
}

/** The palette as it opens: actions and the recent chats. */
export const SearchPalette: Story = { render: () => <Palette query="" /> }

/** With a query: chats by name, matches inside messages, projects. */
export const SearchResults: Story = { render: () => <Palette query="табл" /> }

function Keys() {
  const w = useChatWords()
  return (
    <>
      <Titled />
      <Dialog open onOpenChange={() => {}} title={w.shortcuts} size="md">
        <DialogBody>
          <ShortcutList
            label={w.shortcuts}
            items={[
              { id: 'search', label: w.kSearch, keys: ['Ctrl', 'K'] },
              { id: 'new', label: w.kNewChat, keys: ['Ctrl', '⇧', 'O'] },
              { id: 'sidebar', label: w.kSidebar, keys: ['Ctrl', 'B'] },
              { id: 'panel', label: w.kPanel, keys: ['Ctrl', '.'] },
              { id: 'density', label: w.kDensity, keys: ['Ctrl', 'O'] },
              { id: 'focus', label: w.kFocus, keys: ['/'] },
              { id: 'stop', label: w.kStop, keys: ['Esc'] },
              { id: 'help', label: w.kHelp, keys: ['?'] },
            ]}
          />
        </DialogBody>
      </Dialog>
    </>
  )
}

/** The list a «?» opens. */
export const Shortcuts: Story = { render: () => <Keys /> }

function Windows() {
  const w = useChatWords()
  return (
    <>
      <Titled />
      <Dialog open onOpenChange={() => {}} title={w.usageTitle} size="sm">
        <DialogBody>
          <UsageWindows
            windows={[
              {
                id: '5h',
                title: w.window5h,
                percent: 82,
                used: w.used82,
                resets: w.resets5h,
                tone: 'warn',
              },
              {
                id: 'week',
                title: w.windowWeek,
                percent: 41,
                used: w.used41,
                resets: w.resetsWeek,
              },
              { id: 'disk', title: w.disk, percent: 37, used: w.diskUsed },
            ]}
          />
        </DialogBody>
      </Dialog>
    </>
  )
}

/** Both usage windows and the disk, as the popover and the settings section show them. */
export const UsageDetails: Story = { render: () => <Windows /> }
