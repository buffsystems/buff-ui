import type { Meta, StoryObj } from '@storybook/react-vite'
import { Search } from 'lucide-react'
import type { ReactNode } from 'react'
import {
  Badge,
  Button,
  Callout,
  Card,
  Field,
  Input,
  PageHeader,
  RadioGroup,
  RadioItem,
  Segmented,
  Select,
  SettingsGroup,
  SettingsRow,
  StatGrid,
  StatTile,
  Switch,
  Table,
  useLocale,
} from '../../src/react/index.ts'
import { localeFrame } from '../chat/frame.tsx'
import { inviteWords, P, sampleDates } from './words.ts'

/**
 * #976, design: the operator's side in the admin panel — who came by whose invitation and what
 * it led to, the passes and the letters, what can be revoked or granted by hand, a summary per
 * inviter, the programme's numbers (every one editable here), and the «what this is» choice of
 * the subscription form: only «Оплата» grants the reward.
 */
const meta = {
  title: 'Invites 976/Admin',
  decorators: [localeFrame],
  parameters: { layout: 'padded' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const DASH = '—'

function Grid({
  heads,
  rows,
  nums = [],
}: {
  heads: string[]
  rows: ReactNode[][]
  nums?: number[]
}) {
  return (
    <Table framed>
      <thead>
        <tr>
          {heads.map((h, i) => (
            <th key={h} className={nums.includes(i) ? 'ui-table__num' : undefined}>
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, n) => (
          <tr key={n}>
            {r.map((cell, i) => (
              <td
                key={i}
                className={
                  cell === DASH ? 'ui-table__muted' : nums.includes(i) ? 'ui-table__num' : undefined
                }
              >
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </Table>
  )
}

const user = (login: string) => (
  <Button variant="link" size="inline">
    {login}
  </Button>
)
const act = (...labels: string[]) => (
  <span style={{ display: 'inline-flex', gap: 4, flexWrap: 'wrap' }}>
    {labels.map((l) => (
      <Button key={l} size="sm" variant="ghost">
        {l}
      </Button>
    ))}
  </span>
)

function Page() {
  const locale = useLocale()
  const w = inviteWords(locale)
  const d = sampleDates(locale).short
  const ok = (t: string) => (
    <Badge tone="ok" size="sm">
      {t}
    </Badge>
  )
  const info = (t: string) => (
    <Badge tone="info" size="sm">
      {t}
    </Badge>
  )
  const off = (t: string) => (
    <Badge tone="warn" size="sm">
      {t}
    </Badge>
  )
  const table = (
    <Grid
      heads={[
        w.admInvitee,
        w.admInviter,
        w.admVia,
        w.admRegistered,
        w.admPaid,
        w.admBonus,
        w.admActions,
      ]}
      rows={[
        [user('anna.k'), user('ivan.petrov'), w.admLink, d('12.12.2026'), DASH, DASH, ''],
        [
          user('user-4821'),
          user('ivan.petrov'),
          w.admLink,
          d('03.12.2026'),
          d('12.12.2026'),
          ok(w.admBonusBoth(d('12.12.2026'))),
          act(w.admRevokeReward),
        ],
        [
          user('olga.s'),
          user('maria.v'),
          w.admLetter,
          d('28.11.2026'),
          d('04.12.2026'),
          off(w.admRevoked(d('06.12.2026'))),
          act(w.admGrant),
        ],
        [
          user('user-3310'),
          user('dmitry.k'),
          w.admCode,
          d('20.11.2026'),
          d('01.12.2026'),
          info(w.admBonusWait),
          act(w.admRevokeReward),
        ],
      ]}
    />
  )
  return (
    <div style={{ display: 'grid', gap: 20, maxWidth: 1240 }}>
      <PageHeader title={w.admTitle} subtitle={w.admLead} />
      <StatGrid>
        {[38, 21, 6, '6 000'].map((v, i) => (
          <StatTile key={i} label={w.admStats[i]} value={v} />
        ))}
      </StatGrid>
      <p className="ui-note" style={{ margin: 0 }}>
        {w.admAside}
      </p>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <Segmented
          size="sm"
          label={w.admTitle}
          value="invited"
          onChange={() => {}}
          options={[
            { id: 'invited', label: w.admTabInvited },
            { id: 'letters', label: w.admTabLetters },
            { id: 'inviters', label: w.admTabInviters },
          ]}
        />
        <div style={{ width: 260 }}>
          <Field label={w.admSearch} hideLabel>
            <Input leadingIcon={Search} placeholder={w.admSearch} />
          </Field>
        </div>
      </div>
      <div style={{ display: 'grid', gap: 8 }}>
        {table}
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'flex-end' }}>
          <span className="ui-note">{w.admShown}</span>
          <Button size="sm">{w.admNext}</Button>
        </div>
      </div>
    </div>
  )
}

function Settings() {
  const w = inviteWords(useLocale())
  const numbers = [
    [w.admRewardDays, P.bonus],
    [w.admKeepDays, 30],
    [w.admLettersDay, 10],
  ] as const
  return (
    <form onSubmit={(e) => e.preventDefault()} style={{ maxWidth: 600, display: 'grid', gap: 16 }}>
      <SettingsGroup title={w.admSettings} hint={w.admSettingsNote}>
        <SettingsRow label={w.admOn} hint={w.admOnHint}>
          <Switch defaultChecked aria-label={w.admOn} />
        </SettingsRow>
        {numbers.map(([label, value]) => (
          <SettingsRow key={label} label={label}>
            <div style={{ width: 96 }}>
              <Field label={label} hideLabel>
                <Input compact type="number" min={0} defaultValue={value} />
              </Field>
            </div>
          </SettingsRow>
        ))}
      </SettingsGroup>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <Button variant="primary" type="submit">
          {w.save}
        </Button>
        <span className="ui-note">{w.admSaved}</span>
      </div>
    </form>
  )
}

function Payment({ discount = false }: { discount?: boolean }) {
  const picked = true
  const locale = useLocale()
  const w = inviteWords(locale)
  return (
    <Card style={{ maxWidth: 460, padding: 20 }}>
      <form onSubmit={(e) => e.preventDefault()} style={{ display: 'grid', gap: 14 }}>
        <h3 style={{ margin: 0 }}>{w.admPayTitle}</h3>
        <Field label={w.admPayPlan}>
          <Select defaultValue="0">
            {w.admPassPlanOptions.map((o, i) => (
              <option key={o} value={i}>
                {o}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={w.admPayUntil}>
          <Input defaultValue={locale === 'en' ? '2027-01-12' : '12.01.2027'} inputMode="numeric" />
        </Field>
        <Field
          label={w.admPayKind}
          group
          hint={picked && !discount ? w.admPayPaidHint('ivan.petrov') : undefined}
          error={picked ? undefined : w.admPayKindMissing}
        >
          <RadioGroup defaultValue={picked ? '0' : undefined} aria-label={w.admPayKind}>
            {w.admPayKinds.map((k, i) => (
              <RadioItem key={k} value={String(i)} label={k} />
            ))}
          </RadioGroup>
        </Field>
        {discount && <Callout tone="info">{w.admPayDiscount}</Callout>}
        <div>
          <Button variant="primary" type="submit">
            {w.admPaySave}
          </Button>
        </div>
      </form>
    </Card>
  )
}

/** The invited: who brought whom, what was granted, what can be revoked or granted by hand. */
export const Invited: Story = { render: () => <Page /> }

/** The programme's settings. */
export const ProgrammeSettings: Story = { render: () => <Settings /> }

/** «Оплата» of an invited person: the reward is said before saving. */
export const SubscriptionKindPayment: Story = { render: () => <Payment /> }

/** The next payment of a person with a discount: the operator sees what is due. */
export const SubscriptionWithDiscount: Story = { render: () => <Payment discount /> }
