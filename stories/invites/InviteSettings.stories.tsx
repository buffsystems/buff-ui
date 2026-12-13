import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Brush, Gauge, Gift, Info, UserRound } from 'lucide-react'
import {
  Badge,
  IconButton,
  NavItem,
  SettingsLayout,
  useLayoutMode,
  Tooltip,
  useLocale,
} from '../../src/react/index.ts'
import { appFrame } from '../chat/frame.tsx'
import { ShellDemo } from '../chat/ShellDemo.tsx'
import { InviteSection, sampleInvited, type InviteSectionProps } from './InviteSection.tsx'
import { inviteWords } from './words.ts'

/**
 * #976, design: «Пригласить друга» in settings of the web client and the Buff Code window — a
 * dialog on a desktop and a tablet, a page on a phone-width browser — and the entry to it in the sidebar. Mock-ups for the review; the language follows the toolbar.
 */
const meta = {
  title: 'Invites 976/Settings web and window',
  decorators: [appFrame],
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

type Shown = Omit<InviteSectionProps, 'w' | 'invited' | 'locale'> & {
  list?: 'full' | 'empty' | 'onePaid'
}

function Demo({ list = 'full', ...props }: Shown) {
  const locale = useLocale()
  const w = inviteWords(locale)
  const mode = useLayoutMode()
  const [current, setCurrent] = useState<string | null>('invite')
  const invited =
    list === 'empty'
      ? []
      : list === 'onePaid'
        ? sampleInvited(w, locale).slice(2, 3)
        : sampleInvited(w, locale)
  const settings = (
    <SettingsLayout
      mode={mode.settings}
      open
      onOpenChange={() => {}}
      title={w.settings}
      current={current}
      onSelect={setCurrent}
      sections={[
        { id: 'account', label: w.account, icon: UserRound },
        { id: 'look', label: w.look, icon: Brush },
        { id: 'usage', label: w.usage, icon: Gauge },
        { id: 'invite', label: w.section, icon: Gift, hint: w.sectionHint },
        { id: 'about', label: w.about, icon: Info },
      ]}
    >
      <InviteSection
        w={w}
        locale={locale}
        invited={invited}
        earned={list === 'full' ? 2 : 0}
        canShare={mode.settings === 'page'}
        {...props}
      />
    </SettingsLayout>
  )
  return (
    <>
      {mode.settings !== 'page' && <ShellDemo />}
      {settings}
    </>
  )
}

/**
 * The way in (owner, 12.12): the sidebar — a gift button to the right of the usage bar. Where
 * there is no usage bar (a window on the person's own models), a marked-out row instead.
 */
function SidebarEntry({ accent = false }: { accent?: boolean }) {
  const w = inviteWords(useLocale())
  if (!accent)
    return (
      <ShellDemo
        usageEnd={
          <Tooltip content={w.menuInvite} side="top">
            <IconButton
              icon={Gift}
              aria-label={w.menuInvite}
              size="sm"
              style={{ color: 'var(--primary)' }}
            />
          </Tooltip>
        }
      />
    )
  return (
    <ShellDemo
      noUsage
      footerTop={
        <NavItem
          icon={Gift}
          end={
            <Badge tone="primary" size="sm">
              {w.sideBadge}
            </Badge>
          }
          style={{
            background: 'color-mix(in oklab, var(--primary) 10%, transparent)',
            color: 'var(--primary)',
            fontWeight: 600,
          }}
        >
          {w.menuInvite}
        </NavItem>
      }
    />
  )
}

/** The entry in the sidebar: a gift button to the right of the usage bar. */
export const SidebarRow: Story = { render: () => <SidebarEntry /> }

/** No usage bar in this window: the entry is marked out. */
export const SidebarRowNoUsage: Story = { render: () => <SidebarEntry accent /> }

/** A subscriber with a history of invitations. */
export const Subscriber: Story = { render: () => <Demo /> }

/** A letter has gone out. */
export const LetterSent: Story = { render: () => <Demo form="sent" /> }

/** No subscription: the link, the reward that waits, and the way to name one's inviter. */
export const WithoutSubscription: Story = {
  render: () => <Demo viewer="none" list="onePaid" pending={1} mayEnterCode />,
}
