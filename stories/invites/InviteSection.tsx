// The «Пригласить друга» section of settings (#976), as the web client and the Buff Code window
// would show it. A design mock-up: the states come in as props, nothing is sent anywhere.
import { Check, Copy, Gift, Share2, Sparkles } from 'lucide-react'
import {
  Badge,
  Button,
  Callout,
  CopyField,
  Field,
  Input,
  SettingsGroup,
  SettingsRow,
  Card,
  type BadgeTone,
} from '../../src/react/index.ts'
import { CODE, LINK, inviterName, sampleDates, type InviteWords } from './words.ts'

export type InviteState = 'sent' | 'joined' | 'paid'
export interface Invited {
  /** A masked address the inviter typed, or «Друг по ссылке»: never the friend's login. */
  who: string
  date: string
  state: InviteState
}

export interface InviteSectionProps {
  w: InviteWords
  locale: string
  /** Who looks: a paying subscriber or a person without a subscription. */
  viewer?: 'subscriber' | 'none'
  /** The name has not been given yet. */
  nameMissing?: boolean
  /** The operator has paused the programme: what was earned stays, nothing new is offered. */
  off?: boolean
  invited: Invited[]
  /** What the letter form says after a press. */
  form?: 'idle' | 'busy' | 'sent' | 'bad' | 'own' | 'repeat' | 'failed' | 'dayLimit'
  email?: string
  /** Days of reward already added; 0 — none. */
  earned?: number
  /** Days of reward that wait for the person's own subscription. */
  pending?: number
  /** The link has just been copied. */
  copied?: boolean
  /** A browser with the system share sheet (a phone-width browser, a phone). */
  canShare?: boolean
  /** The invited list is longer than shown. */
  more?: number
  /** The name is refused. */
  nameBad?: boolean
  /** The person came without an invitation and has not paid yet: a code may still be entered. */
  mayEnterCode?: boolean
}

const TONE: Record<InviteState, BadgeTone> = {
  sent: 'neutral',
  joined: 'neutral',
  paid: 'ok',
}

function Benefit({
  icon,
  label,
  value,
  note,
}: {
  icon: React.ReactNode
  label: string
  value: string
  note: string
}) {
  return (
    <Card role="listitem" style={{ display: 'grid', gap: 4, padding: 16, alignContent: 'start' }}>
      <span className="ui-note" style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
        {icon}
        {label}
      </span>
      <b style={{ fontSize: 18 }}>{value}</b>
      <span className="ui-note">{note}</span>
    </Card>
  )
}

export function stateLabel(w: InviteWords): Record<InviteState, string> {
  return {
    sent: w.stSent,
    joined: w.stJoined,
    paid: w.stPaid,
  }
}

export function InviteSection({
  w,
  locale,
  viewer = 'subscriber',
  nameMissing = false,
  off = false,
  invited,
  form = 'idle',
  email = '',
  earned = 0,
  pending = 0,
  copied = false,
  canShare = false,
  more = 0,
  nameBad = false,
  mayEnterCode = false,
}: InviteSectionProps) {
  const label = stateLabel(w)
  const dates = sampleDates(locale)
  const subscriber = viewer === 'subscriber'
  const error =
    form === 'bad'
      ? w.emailBad
      : form === 'own'
        ? w.emailOwn
        : form === 'repeat'
          ? w.emailRepeat
          : undefined
  const list =
    form === 'sent'
      ? [{ who: 'an••@example.com', date: dates.d12, state: 'sent' as const }, ...invited]
      : invited
  return (
    <>
      {off && <Callout tone="neutral">{w.off}</Callout>}
      {!off && (
        <>
          <div
            role="list"
            style={{
              display: 'grid',
              gap: 12,
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              flex: 'none',
            }}
          >
            <Benefit
              icon={<Gift aria-hidden size={18} />}
              label={w.friendGets}
              value={w.friendGetsValue}
              note={w.friendGetsNote}
            />
            <Benefit
              icon={<Sparkles aria-hidden size={18} />}
              label={w.youGet}
              value={w.youGetValue}
              note={subscriber ? w.youGetNote : w.youGetNoPlan}
            />
          </div>

          <SettingsGroup title={w.linkTitle} hint={w.linkHint}>
            <div style={{ display: 'grid', gap: 8 }}>
              <CopyField value={LINK} aria-label={w.linkLabel} />
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <Button variant="primary" leadingIcon={copied ? Check : Copy}>
                  {copied ? w.copied : w.copyLink}
                </Button>
                {canShare && <Button leadingIcon={Share2}>{w.share}</Button>}
                <Button variant="ghost">{w.renewLink}</Button>
              </div>
            </div>
            <SettingsRow label={w.codeLabel} hint={w.codeHint}>
              <div style={{ width: 168 }}>
                <CopyField value={CODE} mono compact aria-label={w.codeLabel} />
              </div>
            </SettingsRow>
          </SettingsGroup>

          <SettingsGroup title={w.nameTitle}>
            <form
              onSubmit={(e) => e.preventDefault()}
              style={{
                display: 'flex',
                gap: 8,
                alignItems: 'flex-start',
                flexWrap: 'wrap',
                maxWidth: 520,
              }}
            >
              <div style={{ flex: '1 1 240px', minWidth: 0 }}>
                <Field
                  label={w.nameLabel}
                  hint={w.nameHint}
                  error={nameBad ? w.nameBad : nameMissing ? w.nameMissing : undefined}
                >
                  <Input
                    defaultValue={
                      nameBad ? 'Служба безопасности банка' : nameMissing ? '' : inviterName(locale)
                    }
                    autoComplete="name"
                    maxLength={40}
                  />
                </Field>
              </div>
              <div style={{ paddingTop: 22 }}>
                <Button type="submit">{w.save}</Button>
              </div>
            </form>
          </SettingsGroup>

          <SettingsGroup title={w.mailTitle} hint={w.mailHint}>
            {form === 'dayLimit' ? (
              <Callout tone="neutral">{w.dayLimit}</Callout>
            ) : (
              <form
                onSubmit={(e) => e.preventDefault()}
                style={{ display: 'grid', gap: 12, maxWidth: 520 }}
              >
                {form === 'sent' && (
                  <Callout tone="ok" role="status">
                    {w.sent}
                  </Callout>
                )}
                <Field label={w.emailLabel} error={error}>
                  <Input
                    type="email"
                    inputMode="email"
                    autoComplete="off"
                    placeholder={w.emailPlaceholder}
                    defaultValue={form === 'sent' ? '' : email}
                  />
                </Field>
                <div style={{ display: 'grid', gap: 6, justifyItems: 'start' }}>
                  <Button type="submit" loading={form === 'busy'} disabled={nameMissing}>
                    {w.send}
                  </Button>
                  <span className="ui-note">{w.consent}</span>
                </div>
                {form === 'failed' && (
                  <Callout tone="crit" role="alert" action={<Button size="sm">{w.retry}</Button>}>
                    {w.failed}
                  </Callout>
                )}
              </form>
            )}
          </SettingsGroup>
        </>
      )}

      <SettingsGroup title={w.listTitle}>
        {earned > 0 && (
          <Callout tone="ok" compact>
            {w.rewardTotal(earned)}
          </Callout>
        )}
        {pending > 0 && (
          <Callout tone="info" compact>
            {w.rewardPending(pending)}
          </Callout>
        )}
        {list.length === 0 ? (
          <p className="ui-note">{w.listEmpty}</p>
        ) : (
          list.map((p, i) => (
            <SettingsRow key={i} label={p.who} hint={p.date}>
              <span
                style={{
                  display: 'inline-flex',
                  gap: 6,
                  flexWrap: 'wrap',
                  justifyContent: 'flex-end',
                }}
              >
                <Badge tone={TONE[p.state]} size="sm">
                  {label[p.state]}
                </Badge>
                {p.state === 'paid' && (
                  <Badge tone={subscriber ? 'primary' : 'info'} size="sm">
                    {subscriber ? w.reward : w.rewardWaits}
                  </Badge>
                )}
              </span>
            </SettingsRow>
          ))
        )}
        {more > 0 && (
          <div>
            <Button variant="ghost" size="sm">
              {w.showMore(more)}
            </Button>
          </div>
        )}
      </SettingsGroup>

      {mayEnterCode && (
        <SettingsGroup>
          <SettingsRow label={w.haveCode} hint={w.haveCodeHint}>
            <Button size="sm">{w.enterCode}</Button>
          </SettingsRow>
        </SettingsGroup>
      )}

      <SettingsGroup title={w.rulesTitle}>
        <ul
          className="ui-note"
          style={{ margin: 0, paddingInlineStart: 18, display: 'grid', gap: 4 }}
        >
          {w.rules.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        <div>
          <Button variant="link" size="inline">
            {w.rulesFull}
          </Button>
        </div>
      </SettingsGroup>
    </>
  )
}

export function sampleInvited(w: InviteWords, locale: string): Invited[] {
  const d = sampleDates(locale)
  return [
    { who: 'ma•••@example.com', date: d.d12, state: 'joined' },
    { who: 'se•••@mail.ru', date: d.d10, state: 'sent' },
    { who: w.friendByLink, date: d.d3, state: 'paid' },
    { who: 'ol••@yandex.ru', date: d.n28, state: 'paid' },
    { who: w.friendByLink, date: d.n20, state: 'joined' },
  ]
}
