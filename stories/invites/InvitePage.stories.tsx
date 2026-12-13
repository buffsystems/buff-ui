import type { CSSProperties } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Check, Gift } from 'lucide-react'
import {
  AuthCard,
  AuthForm,
  AuthLinks,
  Button,
  Callout,
  Card,
  CopyField,
  Field,
  Input,
  PasswordInput,
  useLocale,
} from '../../src/react/index.ts'
import { appFrame, Mark } from '../chat/frame.tsx'
import { CODE, inviterName, inviteWords, LINK, type InviteWords } from './words.ts'

/**
 * #976, design: what the invited friend sees in a browser — the page behind the link
 * (`/i/<code>`), the registration it leads to, and how the link looks in a messenger. The
 * existing consent checkboxes of the registration stay; they are not drawn.
 */
const meta = {
  title: 'Invites 976/Invitation page',
  decorators: [appFrame],
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

function Page({ children }: { children: React.ReactNode }) {
  return (
    <main
      style={{
        minHeight: '100%',
        display: 'grid',
        placeItems: 'start center',
        padding: '32px 16px',
      }}
    >
      <Card style={{ width: '100%', maxWidth: 440 }}>{children}</Card>
    </main>
  )
}

function Stores({ w, code }: { w: InviteWords; code: string }) {
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <span className="ui-note">{w.apps}</span>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {[w.appStore, w.googlePlay, w.ruStore, w.desktop].map((s) => (
          <Button key={s} asChild>
            <a href="#store">{s}</a>
          </Button>
        ))}
      </div>
      <span className="ui-note">{w.appsCode}</span>
      <div style={{ maxWidth: 220 }}>
        <CopyField value={code} mono aria-label={w.regCode} />
      </div>
    </div>
  )
}

function Pitch({ w }: { w: InviteWords }) {
  return (
    <section style={{ display: 'grid', gap: 8 }}>
      <h3 style={{ margin: 0, fontSize: 'inherit', fontWeight: 600 }}>{w.pitchTitle}</h3>
      <p className="ui-note" style={{ margin: 0 }}>
        {w.pitch}
      </p>
      <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 6 }}>
        {w.pitchPoints.map((p) => (
          <li key={p} style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
            <Check aria-hidden size={16} style={{ marginTop: 3, flex: 'none' }} />
            <span>{p}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Invitation() {
  const locale = useLocale()
  const w = inviteWords(locale)
  const name = inviterName(locale)
  return (
    <Page>
      <AuthCard
        mark={<Mark />}
        name="Buff"
        title={w.pageTitle(name)}
        footer={<Stores w={w} code={CODE} />}
      >
        <Callout tone="ok" icon={Gift}>
          {w.pageGift}
        </Callout>
        <Pitch w={w} />
        <p className="ui-note" style={{ margin: 0 }}>
          {w.pageNoGift}
        </p>
        <Button variant="primary" block size="lg">
          {w.accept}
        </Button>
        <p className="ui-note" style={{ margin: 0 }}>
          {w.pageSees(name)}
        </p>
        <AuthLinks>
          <Button variant="link">{w.haveAccount}</Button>
        </AuthLinks>
      </AuthCard>
    </Page>
  )
}

/**
 * Registration with an inviter: straight from the link, or later in the same browser, which
 * remembers the last invitation for 30 days — then the person may take the inviter off.
 */
function Register({ remembered = false }: { remembered?: boolean }) {
  const locale = useLocale()
  const w = inviteWords(locale)
  const name = inviterName(locale)
  return (
    <Page>
      <AuthCard mark={<Mark />} name="Buff" title={w.regTitle}>
        <Callout
          tone="ok"
          icon={Gift}
          action={
            remembered ? (
              <Button size="sm" variant="ghost">
                {w.regRemove}
              </Button>
            ) : undefined
          }
        >
          {remembered ? w.regRemembered(name) : w.regInvitedGift(name)}
        </Callout>
        <p className="ui-note" style={{ margin: 0 }}>
          {w.pageSees(name)}
        </p>
        <AuthForm onSubmit={(e) => e.preventDefault()}>
          <Field label={w.regEmail}>
            <Input type="email" defaultValue="anna@example.com" />
          </Field>
          <Field label={w.regPassword}>
            <PasswordInput defaultValue="correct horse" />
          </Field>
          <Button variant="primary" block type="submit">
            {w.regSubmit}
          </Button>
        </AuthForm>
      </AuthCard>
    </Page>
  )
}

/** How a messenger shows the link, and the text the share sheet sends with it. */
function Preview() {
  const locale = useLocale()
  const w = inviteWords(locale)
  return (
    <main style={{ padding: 24, display: 'grid', gap: 8, maxWidth: 420 }}>
      <div
        style={{
          borderRadius: 14,
          padding: 12,
          display: 'grid',
          gap: 8,
          background: '#eef1f5',
          color: '#1f2328',
        }}
      >
        <span>
          {w.shareText} {LINK}
        </span>
        <div
          style={{
            borderInlineStart: '3px solid #2563eb',
            paddingInlineStart: 10,
            display: 'grid',
            gap: 2,
          }}
        >
          <span style={{ color: '#59636e', fontSize: 13 }}>{w.ogSite}</span>
          <b>{w.ogTitle(inviterName(locale))}</b>
          <span>{w.ogDesc}</span>
          <div
            role="img"
            aria-label="Buff"
            style={{
              marginTop: 6,
              height: 150,
              borderRadius: 8,
              display: 'grid',
              placeItems: 'center',
              background: '#2563eb',
              color: '#fff',
              fontWeight: 600,
              fontSize: 22,
            }}
          >
            <span style={{ display: 'inline-flex', gap: 10, alignItems: 'center' }}>
              <span
                style={
                  {
                    display: 'inline-flex',
                    '--primary': '#ffffff',
                    '--primary-foreground': '#2563eb',
                  } as CSSProperties
                }
              >
                <Mark />
              </span>{' '}
              Buff
            </span>
          </div>
        </div>
      </div>
    </main>
  )
}

/** The page behind the link: who invites, the bonus after the first payment, the price. */
export const Invite: Story = { render: () => <Invitation /> }

/** Registration opened from the link: no code to type. */
export const RegisterFromLink: Story = { render: () => <Register /> }

/** The link was closed; the person signs up later in the same browser. */
export const RegisterRemembered: Story = { render: () => <Register remembered /> }

/** The link in a messenger. */
export const MessengerPreview: Story = { render: () => <Preview /> }
