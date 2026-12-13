import type { Meta, StoryObj } from '@storybook/react-vite'
import { View } from 'react-native'
import {
  Button,
  Callout,
  Card,
  Field,
  IconButton,
  Input,
  Row,
  RowGroup,
  Screen,
  SectionTitle,
  Text,
  TopBar,
  useTheme,
  type Tone,
} from '../../src/native/index.ts'
import { DrawerRow } from '../../src/native/screens/sidebar-parts.tsx'
import { withPhone } from '../mobile/PhoneFrame.tsx'
import { sampleInvited, stateLabel, type InviteState } from './InviteSection.tsx'
import { CODE, inviterName, inviteWords, LINK, sampleDates } from './words.ts'

/**
 * #976, design: «Пригласить друга» in the phone app — the row in the drawer, the screen, the
 * guest's plan, and the invitation code at registration (an app installed from a store does
 * not know which link brought the person, so the code can be typed). «Поделиться» opens the
 * system share sheet.
 */
const meta = {
  title: 'Invites 976/Phone',
  decorators: [withPhone],
  parameters: { layout: 'centered' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const TONE: Record<InviteState, Tone> = {
  sent: 'neutral',
  joined: 'neutral',
  paid: 'ok',
}

type Viewer = 'subscriber' | 'none' | 'guest'

/**
 * The way in (owner, 12.12): the drawer, by the usage bar — not a line inside a menu. A computer's
 * drawer has no usage bar: there the row is marked out. A sketch of the drawer's lower part; the
 * real drawer gets the row with the implementation.
 */
function DrawerEntry({ locale, accent = false }: { locale: string; accent?: boolean }) {
  const w = inviteWords(locale)
  const theme = useTheme()
  const c = theme.colors
  const en = locale === 'en'
  const chats = en
    ? ['Sales report for the third quarter', 'Logo for a coffee shop', 'Letter to the landlord']
    : ['Отчёт по продажам за третий квартал', 'Логотип для кофейни', 'Письмо арендодателю']
  const badge = (
    <View
      style={{
        paddingHorizontal: theme.space(2),
        paddingVertical: 2,
        borderRadius: 999,
        backgroundColor: accent ? c.primary : c.accent,
      }}
    >
      <Text variant="caption" style={{ color: accent ? c.primaryForeground : c.primary }}>
        {w.sideBadge}
      </Text>
    </View>
  )
  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: 'rgba(5, 8, 16, 0.5)' }}>
      <View style={{ width: '84%', backgroundColor: c.background }}>
        <View style={{ padding: theme.space(2), paddingTop: theme.space(12), gap: 2 }}>
          <DrawerRow
            icon="monitorSmartphone"
            label={accent ? 'MacBook Pro' : en ? 'Buff in the cloud' : 'Buff в облаке'}
            strong
            onPress={() => {}}
          />
          <DrawerRow icon="plus" label={en ? 'New chat' : 'Новый чат'} onPress={() => {}} />
          <DrawerRow icon="search" label={en ? 'Search' : 'Поиск'} onPress={() => {}} />
          <Text
            variant="caption"
            tone="muted"
            style={{ paddingHorizontal: theme.space(4), paddingTop: theme.space(3) }}
          >
            {en ? 'Chats' : 'Чаты'}
          </Text>
          {chats.map((t) => (
            <DrawerRow key={t} label={t} onPress={() => {}} />
          ))}
        </View>
        <View style={{ flex: 1 }} />
        <View
          style={{ borderTopWidth: 1, borderTopColor: c.border, padding: theme.space(2), gap: 2 }}
        >
          {accent && (
            <View style={{ backgroundColor: c.accent, borderRadius: theme.radius.md }}>
              <DrawerRow
                icon="gift"
                label={w.menuInvite}
                strong
                trailing={badge}
                onPress={() => {}}
              />
            </View>
          )}
          {!accent && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: theme.space(3),
                paddingLeft: theme.space(4),
                minHeight: theme.touch,
              }}
            >
              <Text variant="caption" tone="muted">
                {en ? '5 hours' : '5 часов'}
              </Text>
              <View style={{ flex: 1, height: 4, borderRadius: 4, backgroundColor: c.muted2 }}>
                <View
                  style={{ width: '82%', height: 4, borderRadius: 4, backgroundColor: c.warning }}
                />
              </View>
              <Text variant="caption" tone="muted">
                82 %
              </Text>
              <IconButton icon="gift" label={w.menuInvite} onPress={() => {}} />
            </View>
          )}
          <DrawerRow icon="settings" label={en ? 'Settings' : 'Настройки'} onPress={() => {}} />
        </View>
      </View>
    </View>
  )
}

function Benefit({
  icon,
  label,
  value,
  note,
}: {
  icon: 'gift' | 'sparkles'
  label: string
  value: string
  note: string
}) {
  return (
    <Row icon={icon} top title={`${label}: ${value}`} lines={2} subtitle={note} subtitleLines={4} />
  )
}

interface ScreenProps {
  locale: string
  viewer?: Viewer
  nameMissing?: boolean
  list?: 'full' | 'empty'
  form?: 'idle' | 'busy' | 'sent' | 'bad' | 'failed' | 'dayLimit'
  pending?: number
  off?: boolean
}

function InviteScreen({
  locale,
  viewer = 'subscriber',
  nameMissing = false,
  list = 'full',
  form = 'idle',
  pending = 0,
  off = false,
}: ScreenProps) {
  const w = inviteWords(locale)
  const d = sampleDates(locale)
  const theme = useTheme()
  const label = stateLabel(w)
  const subscriber = viewer === 'subscriber'
  const base = list === 'empty' ? [] : sampleInvited(w, locale)
  const invited =
    form === 'sent'
      ? [{ who: 'an••@example.com', date: d.d12, state: 'sent' as const }, ...base]
      : base
  const gap = { gap: theme.space(3) }
  return (
    <>
      <TopBar title={w.section} onBack={() => {}} />
      <Screen padded>
        <View
          style={{ gap: theme.space(5), paddingTop: theme.space(2), paddingBottom: theme.space(6) }}
        >
          {off && <Callout tone="neutral">{w.off}</Callout>}
          {!off && (
            <>
              <RowGroup>
                <Benefit
                  icon="gift"
                  label={w.friendGets}
                  value={w.friendGetsValue}
                  note={w.friendGetsNote}
                />
                <Benefit
                  icon="sparkles"
                  label={w.youGet}
                  value={w.youGetValue}
                  note={subscriber ? w.youGetNote : w.youGetNoPlan}
                />
              </RowGroup>

              <View style={gap}>
                <SectionTitle>{w.linkTitle}</SectionTitle>
                <Card>
                  <View style={gap}>
                    <Text variant="caption" tone="muted">
                      {w.linkHint}
                    </Text>
                    <Text variant="mono" selectable>
                      {LINK.replace('https://', '')}
                    </Text>
                    <View style={{ gap: theme.space(2) }}>
                      <Button variant="primary" leadingIcon="share" block onPress={() => {}}>
                        {w.share}
                      </Button>
                      <Button leadingIcon="copy" block onPress={() => {}}>
                        {w.copy}
                      </Button>
                    </View>
                  </View>
                </Card>
                <Card>
                  <View style={gap}>
                    <Text variant="caption" tone="muted">
                      {w.codeLabel}
                    </Text>
                    <View
                      style={{ flexDirection: 'row', gap: theme.space(2), alignItems: 'center' }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text variant="mono" selectable>
                          {CODE}
                        </Text>
                      </View>
                      <Button leadingIcon="copy" size="sm" onPress={() => {}}>
                        {w.copy}
                      </Button>
                    </View>
                    <Text variant="caption" tone="muted">
                      {w.codeHint}
                    </Text>
                  </View>
                </Card>
                <RowGroup>
                  <Row title={w.renewLink} chevron onPress={() => {}} />
                </RowGroup>
              </View>

              <View style={gap}>
                <SectionTitle>{w.nameTitle}</SectionTitle>
                <Field
                  label={w.nameLabel}
                  hint={w.nameHint}
                  error={nameMissing ? w.nameMissing : undefined}
                >
                  <Input defaultValue={nameMissing ? '' : inviterName(locale)} maxLength={40} />
                </Field>
                <Button onPress={() => {}}>{w.save}</Button>
              </View>

              <View style={gap}>
                <SectionTitle>{w.mailTitle}</SectionTitle>
                {form === 'dayLimit' ? (
                  <Callout tone="neutral">{w.dayLimit}</Callout>
                ) : (
                  <>
                    <Field
                      label={w.emailLabel}
                      error={form === 'bad' ? w.emailBad : undefined}
                      hint={w.mailHint}
                    >
                      <Input
                        icon="mail"
                        placeholder={w.emailPlaceholder}
                        defaultValue={
                          form === 'bad'
                            ? 'anna@example'
                            : form === 'idle' || form === 'sent'
                              ? ''
                              : 'anna@example.com'
                        }
                        invalid={form === 'bad'}
                        keyboardType="email-address"
                        autoCapitalize="none"
                      />
                    </Field>
                    <Button
                      leadingIcon="send"
                      block
                      loading={form === 'busy'}
                      disabled={nameMissing}
                      onPress={() => {}}
                    >
                      {w.send}
                    </Button>
                    <Text variant="caption" tone="muted">
                      {w.consent}
                    </Text>
                    {form === 'sent' && <Callout tone="ok">{w.sent}</Callout>}
                    {form === 'failed' && (
                      <Callout
                        tone="crit"
                        action={
                          <Button size="sm" onPress={() => {}}>
                            {w.retry}
                          </Button>
                        }
                      >
                        {w.failed}
                      </Callout>
                    )}
                  </>
                )}
              </View>
            </>
          )}

          <View style={gap}>
            <SectionTitle>{w.listTitle}</SectionTitle>
            {list === 'full' && <Callout tone="ok">{w.rewardTotal(2)}</Callout>}
            {pending > 0 && <Callout tone="info">{w.rewardPending(pending)}</Callout>}
            {invited.length === 0 ? (
              <Text variant="caption" tone="muted" style={{ paddingHorizontal: theme.space(4) }}>
                {w.listEmpty}
              </Text>
            ) : (
              <RowGroup>
                {invited.map((p, i) => (
                  <Row
                    key={i}
                    title={p.who}
                    subtitle={`${p.date} · ${label[p.state]}${p.state === 'paid' ? ` · ${w.reward}` : ''}`}
                    subtitleLines={2}
                    label={`${p.who}, ${label[p.state]}`}
                    subtitleState={TONE[p.state] === 'neutral' ? undefined : TONE[p.state]}
                  />
                ))}
              </RowGroup>
            )}
          </View>

          {viewer === 'none' && (
            <RowGroup>
              <Row title={w.haveCode} subtitle={w.haveCodeHint} chevron onPress={() => {}} />
            </RowGroup>
          )}

          <View style={{ gap: theme.space(1), paddingHorizontal: theme.space(4) }}>
            {w.rules.map((r) => (
              <Text key={r} variant="caption" tone="muted">
                {`• ${r}`}
              </Text>
            ))}
            <Button variant="ghost" size="sm" onPress={() => {}}>
              {w.rulesFull}
            </Button>
          </View>
        </View>
      </Screen>
    </>
  )
}

type CodeState = 'empty' | 'ok' | 'bad'

function RegisterCode({ locale, state }: { locale: string; state: CodeState }) {
  const w = inviteWords(locale)
  const theme = useTheme()
  const name = inviterName(locale)
  const value = { empty: '', ok: CODE, bad: 'K7QM-0000' }[state]
  return (
    <>
      <TopBar title={w.regTitle} onBack={() => {}} />
      <Screen
        padded
        footer={
          <View style={{ padding: theme.space(4) }}>
            <Button variant="primary" block onPress={() => {}}>
              {w.regSubmit}
            </Button>
          </View>
        }
      >
        <View style={{ gap: theme.space(4), paddingTop: theme.space(2) }}>
          <Field label={w.regEmail}>
            <Input icon="mail" defaultValue="anna@example.com" />
          </Field>
          <Field label={w.regPassword}>
            <Input defaultValue="correct horse" secureTextEntry />
          </Field>
          <Field label={w.regCode} hint={state === 'empty' ? w.regCodeHint : undefined}>
            <Input defaultValue={value} autoCapitalize="characters" />
          </Field>
          {state === 'ok' && (
            <>
              <Callout tone="ok" icon="gift">
                {w.regCodeOk(name)}
              </Callout>
              <Text variant="caption" tone="muted">
                {w.pageSees(name)}
              </Text>
            </>
          )}
          {state === 'bad' && <Callout tone="warn">{w.regCodeBad}</Callout>}
        </View>
      </Screen>
    </>
  )
}

const L = (ctx: { globals: Record<string, unknown> }) => (ctx.globals.locale as string) ?? 'ru'
const screen = (props: Omit<ScreenProps, 'locale'>): Story => ({
  render: (_, ctx) => <InviteScreen locale={L(ctx)} {...props} />,
})
const register = (state: CodeState): Story => ({
  render: (_, ctx) => <RegisterCode locale={L(ctx)} state={state} />,
})

/** The entry in the drawer, over the usage bar (the cloud). */
export const DrawerRowCloud: Story = {
  render: (_, ctx) => <DrawerEntry locale={L(ctx)} />,
}

/** A computer's drawer has no usage bar: the entry is marked out. */
export const DrawerRowComputer: Story = {
  render: (_, ctx) => <DrawerEntry locale={L(ctx)} accent />,
}

/** A subscriber with a history of invitations. */
export const Subscriber = screen({})

/** A friend's code typed at sign-up in the app. */
export const RegisterCodeTyped = register('ok')
