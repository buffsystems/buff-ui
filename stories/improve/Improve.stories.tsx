import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  Brush,
  Database,
  Download,
  Info,
  Link,
  NotebookPen,
  Pencil,
  Sparkles,
  Trash2,
  UserRound,
} from 'lucide-react'
import {
  ImproveOffer,
  ImproveOne,
  ImprovePick,
  ImproveSettings,
  ImproveThanks,
  MenuList,
  MenuListItem,
  MenuListSeparator,
  SettingsLayout,
  useLayoutMode,
  useLocale,
} from '../../src/react/index.ts'
import { improveWords } from '../../src/shared/improve-words.ts'
import { appFrame, useChatWords } from '../chat/frame.tsx'
import { ShellDemo } from '../chat/ShellDemo.tsx'
import { improveChats, improveSent, partlyPicked } from './fixtures.ts'

/** «Помочь улучшить модель» (#1237) in the Buff Code window and on code.buff.systems. */
const meta = {
  title: 'Improve/Window',
  decorators: [appFrame],
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>
const noop = () => undefined

/** Once every 50 new chats, over a quiet screen. */
export const Offer: Story = {
  render: () => (
    <>
      <ShellDemo />
      <ImproveOffer open onShare={noop} onLater={noop} onDecline={noop} />
    </>
  ),
}

function Pick({ part = false }: { part?: boolean }) {
  const chats = improveChats(useLocale())
  return (
    <>
      <ShellDemo />
      <ImprovePick
        open
        chats={chats}
        {...(part ? { picked: partlyPicked } : {})}
        onSend={noop}
        onClose={noop}
      />
    </>
  )
}

/** After «Поделиться»: every past chat ticked. */
export const PickAll: Story = { render: () => <Pick /> }

/** Some chats unticked; one chat was sent before and has changed since. */
export const PickPart: Story = { render: () => <Pick part /> }

/** After «Не буду делиться». */
export const Declined: Story = {
  render: () => (
    <>
      <ShellDemo />
      <ImproveThanks open onClose={noop} />
    </>
  ),
}

function Menu() {
  const locale = useLocale()
  const en = locale === 'en'
  return (
    <>
      <ShellDemo title={improveChats(locale)[0]!.title} />
      <div style={{ position: 'fixed', top: 52, right: 12, zIndex: 40 }}>
        <div className="ui-menu" style={{ minWidth: 260 }}>
          <MenuList>
            <MenuListItem icon={Info} label={en ? 'About the chat' : 'О чате'} onSelect={noop} />
            <MenuListItem icon={Pencil} label={en ? 'Rename' : 'Переименовать'} onSelect={noop} />
            <MenuListSeparator />
            <MenuListItem icon={Link} label={en ? 'Share…' : 'Поделиться…'} onSelect={noop} />
            <MenuListItem icon={Download} label={en ? 'Export…' : 'Экспорт…'} onSelect={noop} />
            <MenuListItem icon={Sparkles} label={improveWords(locale)('action')} onSelect={noop} />
            <MenuListSeparator />
            <MenuListItem
              icon={Trash2}
              destructive
              label={en ? 'Delete the chat' : 'Удалить чат'}
              onSelect={noop}
            />
          </MenuList>
        </div>
      </div>
    </>
  )
}

/** The chat's «…»: the new item beside «Экспорт…». */
export const ChatMenu: Story = { render: () => <Menu /> }

function One() {
  const chat = improveChats(useLocale())[0]!
  return (
    <>
      <ShellDemo />
      <ImproveOne open title={chat.title} onSend={noop} onClose={noop} />
    </>
  )
}

/** One chat, from its menu. */
export const OneChat: Story = { render: () => <One /> }

function Settings({ confirming = false, signedIn = true }) {
  const w = useChatWords()
  const mode = useLayoutMode()
  return (
    <>
      {mode.settings !== 'page' && <ShellDemo signedIn={signedIn} />}
      <SettingsLayout
        mode={mode.settings}
        open
        onOpenChange={noop}
        title={w.settings}
        current="data"
        onSelect={noop}
        sections={[
          { id: 'account', label: w.sAccount, icon: UserRound },
          { id: 'look', label: w.sLook, icon: Brush },
          { id: 'memory', label: w.sMemory, icon: NotebookPen },
          { id: 'data', label: w.sData, icon: Database },
          { id: 'about', label: w.sAbout, icon: Info },
        ]}
      >
        <ImproveSettings
          ask
          every={50}
          signedIn={signedIn}
          sent={improveSent(useLocale())}
          confirming={confirming}
          onAsk={noop}
          onPick={noop}
          onRemove={noop}
          onRemoveAll={noop}
        />
      </SettingsLayout>
    </>
  )
}

/** Settings → Data, not signed in: one chat on its way, one waiting for tomorrow, two sent. */
export const InSettings: Story = { render: () => <Settings signedIn={false} /> }

export const DeleteAll: Story = { render: () => <Settings confirming /> }
