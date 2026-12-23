import type { ReactNode } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { ChevronDown, Plus } from 'lucide-react'
import {
  Chip,
  Composer,
  IconButton,
  SendButton,
  SignInOffer,
  useLocale,
} from '../../src/react/index.ts'
import { signInOfferWords } from '../../src/shared/sign-in-offer-words.ts'
import { appFrame, useChatWords } from '../chat/frame.tsx'
import { ShellDemo } from '../chat/ShellDemo.tsx'

/**
 * The quiet offer to sign in to code.buff.systems (#1238) in Buff Code without a model: nothing
 * opens by itself; closed, it does not come back.
 */
const meta = {
  title: 'Sign-in/Offer',
  component: SignInOffer,
  decorators: [appFrame],
  parameters: { layout: 'fullscreen' },
  args: { onSignIn: () => {}, onOwnProvider: () => {}, onClose: () => {} },
} satisfies Meta<typeof SignInOffer>

export default meta
type Story = StoryObj<typeof meta>

function Box() {
  const w = useChatWords()
  return (
    <Composer
      value=""
      onChange={() => {}}
      onSubmit={() => {}}
      placeholder={w.ask}
      label={w.message}
      leading={<IconButton icon={Plus} aria-label={w.attach} size="sm" />}
      trailing={
        <Chip onClick={() => {}}>
          {w.tierOptimal} <ChevronDown aria-hidden />
        </Chip>
      }
      send={<SendButton mode="send" label={w.send} disabled />}
    />
  )
}

function Start({ children }: { children?: ReactNode }) {
  const w = useChatWords()
  return (
    <ShellDemo noUsage>
      <div className="sb-home">
        <h1>{w.greeting}</h1>
        <div style={{ display: 'grid', gap: 8, width: '100%', maxWidth: 720, marginTop: 24 }}>
          {children}
          <Box />
        </div>
      </div>
    </ShellDemo>
  )
}

/** The window's first screen: the offer over the message box. */
export const Window: Story = {
  render: (args) => (
    <Start>
      <SignInOffer {...args} />
    </Start>
  ),
}

/** Closed: the screen as it is, with nothing in the offer's place. */
export const Closed: Story = { render: () => <Start /> }

/** The narrowest place it stands in: the buttons go under the text. */
export const Narrow: Story = {
  render: (args) => (
    <div style={{ maxWidth: 340, padding: 16 }}>
      <SignInOffer {...args} />
    </div>
  ),
}

/** A picture of the Buff Code console's line (#1238): the console draws it itself. */
function ConsoleView() {
  const t = signInOfferWords(useLocale())
  const w = useChatWords()
  const muted = '#8a8f98'
  return (
    <div
      style={{
        display: 'grid',
        height: '100%',
        placeItems: 'center',
        background: '#0a0a0a',
        color: '#eeeeee',
        font: '14px/22px var(--font-mono)',
      }}
    >
      <div style={{ width: '75ch', maxWidth: '100%' }}>
        <div style={{ display: 'flex', gap: '1ch', padding: '0 2ch', color: muted }}>
          <span>◆</span>
          <span style={{ flex: 1 }}>
            <span style={{ color: '#eeeeee' }}>{t('title')}</span> · {t('text')}{' '}
            <span style={{ color: '#5b8cff' }}>/connect</span>
          </span>
          <span>✕</span>
        </div>
        <div style={{ marginTop: 22, padding: '22px 2ch', background: '#1b1c1f', color: muted }}>
          {w.ask}
        </div>
      </div>
    </div>
  )
}

export const Console: Story = { render: () => <ConsoleView /> }
