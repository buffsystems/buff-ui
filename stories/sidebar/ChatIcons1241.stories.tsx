import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Folder, FolderInput, Pencil, Pin, SmilePlus, Archive } from 'lucide-react'
import {
  ChatIconGlyph,
  ChatIconPicker,
  ChatRow,
  Crumbs,
  MenuList,
  MenuListItem,
} from '../../src/react/index.ts'
import type { ChatIcon, ChatIconChoices, ChatState } from '../../src/shared/sidebar/menu.ts'
import { chatIconChoices } from '../../src/shared/sidebar/icon-choices.ts'
import { appFrame } from '../chat/frame.tsx'
import { STATE_WORDS } from './fixtures.ts'
import { MARKED, RECENT_ICONS } from './icons-1241.ts'
import { SidebarDemo } from './SidebarDemo.tsx'

/**
 * #1241 on the web and in the window: the pinned chats stand over the projects, in the order they
 * were pinned; a chat wears the person's own icon in the lists and in its heading, its state on
 * the icon's corner; the button beside the switch of the view finds chats by their icon.
 */
const meta = {
  title: 'Sidebar/Chat icons 1241',
  decorators: [appFrame],
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const CHOICES = chatIconChoices('ru')

const stay = (e: { preventDefault(): void }) => e.preventDefault()

function Head({ icon }: { icon?: ChatIcon }) {
  return (
    <div style={{ padding: '14px 24px', borderBottom: '1px solid var(--border)' }}>
      <Crumbs
        label="Путь"
        icon={icon && <ChatIconGlyph icon={icon} />}
        steps={[
          <a key="p" href="#/p/site" onClick={stay}>
            <Folder aria-hidden />
            Сайт кофейни
          </a>,
        ]}
        current="Меню на осень"
      />
    </div>
  )
}

const autumn: ChatIcon = { type: 'emoji', emoji: '🍂' }

export const Projects: Story = {
  render: () => (
    <SidebarDemo surface="web" view="projects" chats={MARKED}>
      <Head icon={autumn} />
    </SidebarDemo>
  ),
}
export const Recents: Story = {
  render: () => (
    <SidebarDemo surface="window" view="recents" chats={MARKED}>
      <Head icon={autumn} />
    </SidebarDemo>
  ),
}
/** The button beside the switch, open: the icons in use and how many chats carry each. */
export const FilterOpen: Story = {
  render: () => (
    <SidebarDemo surface="web" view="projects" chats={MARKED} iconsOpen>
      <Head icon={autumn} />
    </SidebarDemo>
  ),
}
/** One icon looked for: only its chats, from every project; the button wears the icon. */
export const Filtered: Story = {
  render: () => (
    <SidebarDemo surface="web" view="projects" chats={MARKED} iconFilter="emoji:🚀">
      <Head icon={autumn} />
    </SidebarDemo>
  ),
}

function Picker({ start, choices = CHOICES }: { start?: ChatIcon; choices?: ChatIconChoices }) {
  const [icon, setIcon] = useState(start)
  return (
    <SidebarDemo surface="web" view="projects" chats={MARKED}>
      <Head icon={icon} />
      <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', padding: 24 }}>
        <div className="ui-popover" style={{ width: 220, padding: 6 }}>
          <MenuList label="Действия с чатом">
            <MenuListItem icon={Pencil} label="Переименовать" onSelect={() => {}} />
            <MenuListItem icon={Pin} label="Закрепить" onSelect={() => {}} />
            <MenuListItem icon={SmilePlus} label="Сменить иконку" onSelect={() => {}} />
            <MenuListItem icon={FolderInput} label="Перенести в проект" onSelect={() => {}} />
            <MenuListItem icon={Archive} label="В архив" onSelect={() => {}} />
          </MenuList>
        </div>
        <div className="ui-popover">
          <ChatIconPicker value={icon} choices={choices} recent={RECENT_ICONS} onPick={setIcon} />
        </div>
      </div>
    </SidebarDemo>
  )
}
/** «Сменить иконку» of a chat's menu: the emoji. */
export const PickEmoji: Story = { render: () => <Picker start={autumn} /> }
/** The icons, in one of nine colours. */
export const PickIcon: Story = {
  render: () => <Picker start={{ type: 'lucide', name: 'Rocket', color: 'purple' }} />,
}

const STATES: ChatState[] = ['done', 'running', 'waiting', 'background', 'unread', 'error']
const ICONS: [string, ChatIcon | undefined][] = [
  ['Обычная', undefined],
  ['Эмодзи', { type: 'emoji', emoji: '🚀' }],
  ['Lucide', { type: 'lucide', name: 'Rocket', color: 'purple' }],
  ['Без иконки', { type: 'none' }],
]
/** Every state beside every kind of icon. */
export const States: Story = {
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, padding: 24 }}>
      {ICONS.map(([name, icon]) => (
        <div key={name} style={{ width: 260 }}>
          <p className="ui-note">{name}</p>
          {STATES.map((state) => (
            <ChatRow key={state} title={STATE_WORDS[state]} state={state} unread={3} icon={icon}>
              <a href="#/c" onClick={stay} />
            </ChatRow>
          ))}
        </div>
      ))}
    </div>
  ),
}
