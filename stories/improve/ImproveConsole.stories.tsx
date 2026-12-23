import type { ReactNode } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useLocale } from '../../src/react/index.ts'
import { improveGroups } from '../../src/shared/improve-model.ts'
import { improveWords } from '../../src/shared/improve-words.ts'
import { appFrame } from '../chat/frame.tsx'
import { improveChats, partlyPicked } from './fixtures.ts'

/** A picture of the Buff Code console's dialogs (#1237): the console draws them itself. */
const meta = {
  title: 'Improve/Console',
  decorators: [appFrame],
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const muted = '#8a8f98'
const line = { display: 'flex', justifyContent: 'space-between', gap: '2ch' } as const

function Terminal({ title, children }: { title: string; children: ReactNode }) {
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
      <div style={{ width: '76ch', padding: '22px 3ch', background: '#1b1c1f' }}>
        <div style={line}>
          <b>{title}</b>
          <span style={{ color: muted }}>esc</span>
        </div>
        {children}
      </div>
    </div>
  )
}

function Keys({ items, active }: { items: string[]; active: number }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1ch', marginTop: 22 }}>
      {items.map((item, i) => (
        <span
          key={item}
          style={{
            padding: '0 2ch',
            background: i === active ? '#5b8cff' : '#2a2c31',
            color: i === active ? '#0a0a0a' : '#eeeeee',
          }}
        >
          {item}
        </span>
      ))}
    </div>
  )
}

function OfferView() {
  const t = improveWords(useLocale())
  return (
    <Terminal title={t('offerTitle')}>
      <p style={{ margin: '22px 0' }}>{t('offerLead')}</p>
      {(['pointConsent', 'pointPeople', 'pointWhole'] as const).map((word) => (
        <div key={word} style={{ display: 'flex', gap: '1ch' }}>
          <span style={{ color: '#5b8cff' }}>•</span>
          <span>{t(word)}</span>
        </div>
      ))}
      <Keys items={[t('decline'), t('later'), t('share')]} active={2} />
    </Terminal>
  )
}

function PickView() {
  const locale = useLocale()
  const t = improveWords(locale)
  const chats = improveChats(locale)
  return (
    <Terminal title={t('pickTitle')}>
      <p style={{ margin: '0 0 22px', color: muted }}>{t('pickLead')}</p>
      {improveGroups(chats).map((group) => (
        <div key={group.project ?? ''}>
          <div style={{ color: '#5b8cff' }}>{group.project ?? t('noProject')}</div>
          {group.chats.map((chat) => (
            <div
              key={chat.id}
              style={{ ...line, background: chat.id === '2' ? '#2a2c31' : undefined }}
            >
              <span>
                {partlyPicked.includes(chat.id) ? '[x]' : '[ ]'} {chat.title}
              </span>
              <span style={{ color: muted }}>
                {chat.changed ? `${t('changed')} · ` : ''}
                {chat.when}
              </span>
            </div>
          ))}
        </div>
      ))}
      <Keys items={[t('cancel'), t.send(partlyPicked.length)]} active={1} />
    </Terminal>
  )
}

export const Offer: Story = { render: () => <OfferView /> }
export const Pick: Story = { render: () => <PickView /> }
