import type { Meta, StoryObj } from '@storybook/react-vite'
import { CODE, inviterName, inviteWords, LINK } from './words.ts'

/**
 * #976, design: the invitation letter. Mail clients know no design system, so the letter is
 * drawn the way the service's other letters are (tables and inline styles in the real
 * template, a plain-text twin, `color-scheme` for dark clients); here it is a picture of it.
 * Sent from an address of its own (`invite@…`), not the one the sign-in codes come from, with
 * a one-press unsubscribe header. `Short` is the variant for the lawyer: no list of benefits.
 */
const meta = {
  title: 'Invites 976/Letter',
  parameters: { layout: 'fullscreen', a11y: { test: 'todo' } },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif"

function Letter({ short = false }: { short?: boolean }, locale: string) {
  const dark = false
  const w = inviteWords(locale)
  const name = inviterName(locale)
  const link = `${LINK}?m=3fa9`
  const c = dark
    ? {
        bg: '#010409',
        card: '#0d1117',
        edge: '#30363d',
        fg: '#e6edf3',
        muted: '#9198a1',
        a: '#58a6ff',
      }
    : {
        bg: '#f6f8fa',
        card: '#ffffff',
        edge: '#d0d7de',
        fg: '#1f2328',
        muted: '#59636e',
        a: '#0969da',
      }
  const muted = { fontSize: 12, lineHeight: '18px', color: c.muted }
  const body = { fontSize: 14, lineHeight: '22px', color: c.fg }
  return (
    <div style={{ background: c.bg, padding: '24px 12px', fontFamily: FONT, minHeight: '100%' }}>
      <div style={{ maxWidth: 600, margin: '0 auto 12px', ...muted }}>
        <div>
          <strong style={{ color: c.fg }}>{w.mailFrom}</strong> &lt;invite@mail.buff.systems&gt;
        </div>
        <div style={{ color: c.fg, fontSize: 14 }}>{w.mailSubject(name)}</div>
      </div>
      <div style={{ maxWidth: 600, margin: '0 auto' }}>
        <div style={{ padding: '8px 4px 16px', fontSize: 18, fontWeight: 600, color: c.fg }}>
          Buff
        </div>
        <div
          style={{
            background: c.card,
            border: `1px solid ${c.edge}`,
            borderRadius: 12,
            padding: 24,
          }}
        >
          <div style={{ fontSize: 20, fontWeight: 600, color: c.fg, paddingBottom: 8 }}>
            {w.mailHeading(name)}
          </div>
          <div style={{ ...body, paddingBottom: 16 }}>{w.mailIntro(name)}</div>
          {short ? (
            <div style={{ ...body, paddingBottom: 24 }}>{w.mailShort}</div>
          ) : (
            <>
              <div style={{ ...body, paddingBottom: 8 }}>{w.pitch}</div>
              <ul style={{ ...body, margin: 0, padding: '0 0 16px 18px' }}>
                {w.pitchPoints.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </>
          )}
          <div style={{ ...body, color: c.muted, paddingBottom: 24 }}>{w.pageNoGift}</div>
          <div style={{ textAlign: 'center', paddingBottom: 24 }}>
            <a
              href="#accept"
              style={{
                display: 'inline-block',
                background: '#1f6feb',
                color: '#ffffff',
                fontSize: 15,
                fontWeight: 600,
                textDecoration: 'none',
                padding: '14px 28px',
                borderRadius: 8,
              }}
            >
              {w.accept}
            </a>
          </div>
          <div style={{ ...muted, paddingBottom: 16 }}>
            {w.mailLinkNote}
            <br />
            <a href="#accept" style={{ color: c.muted, wordBreak: 'break-all' }}>
              {link}
            </a>
          </div>
          <div style={{ ...body, paddingBottom: 4 }}>
            {w.apps}:{' '}
            {[w.appStore, w.googlePlay, w.ruStore, w.desktop].map((s, i) => (
              <span key={s}>
                {i > 0 && ' · '}
                <a href="#store" style={{ color: c.a }}>
                  {s}
                </a>
              </span>
            ))}
          </div>
          <div style={{ ...body, paddingBottom: 12 }}>
            {w.appsCode} <strong style={{ fontFamily: 'monospace' }}>{CODE}</strong>
          </div>
          <div style={{ ...muted, paddingBottom: 16 }}>{w.pageSees(name)}</div>
          <div style={{ borderTop: `1px solid ${c.edge}`, paddingTop: 16, ...muted }}>
            {w.mailWhy(name, 'iv••@gmail.com')}
            <br />
            <br />
            {w.mailOperator}
            <br />
            <br />
            {[w.mailStop, w.mailPolicy, w.mailRules].map((s, i) => (
              <span key={s}>
                {i > 0 && ' · '}
                <a href="#foot" style={{ color: c.muted }}>
                  {s}
                </a>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/** The letter: who invites, the bonus after the first payment, what Buff is, the apps. */
export const Full: Story = {
  render: (_, ctx) => Letter({}, ctx.globals.locale as string),
}

/** The short variant for the lawyer: who invites, what it is, the button. */
export const Short: Story = {
  render: (_, ctx) => Letter({ short: true }, ctx.globals.locale as string),
}
