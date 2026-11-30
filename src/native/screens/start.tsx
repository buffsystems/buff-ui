/** @jsxRuntime automatic */
/*
  The start screen (#994): what the app opens on. A composer, as in the leaders' apps, and on
  the same screen the person's own computers — open one in a tap, or connect one, no account
  needed. Who the message goes to is a chip in the composer: Buff (the account's agent) or a
  connected computer. What happens on «send» is the host's: a sheet for a guest, the chat for
  everyone else.
*/
import '../strings/start.ts'
import { Pressable, ScrollView, View } from 'react-native'
import { Badge, StatusDot } from '../Badge.tsx'
import { Button, IconButton } from '../Button.tsx'
import { Card } from '../Card.tsx'
import { Chip } from '../Chip.tsx'
import { Icon } from '../Icon.tsx'
import type { IconName } from '../icons.ts'
import type { Attachment, AttentionItem, Install } from '../model.ts'
import { Row, RowGroup } from '../Row.tsx'
import { Screen } from '../Screen.tsx'
import { Text } from '../Text.tsx'
import { useT, useTheme } from '../theme.tsx'
import { Composer } from './buffcode/composer.tsx'
import { ComposerChip } from './buffcode/composer-parts.tsx'
import { AttentionRow, installIcon } from './home.tsx'
import { statusLabel, statusTone } from './status.tsx'
import { TopBarBell } from '../NotificationsBell.tsx'
import { useDrawerSwipe } from '../drawer-swipe.ts'

/** Who a message from the start screen goes to: the account's agent, or a connected computer. */
export interface StartTarget {
  /** `buff` — the account's agent; otherwise an install's id. */
  id: string
  name: string
  /** A computer that is not on the link now: said on the chip. */
  offline?: boolean
  /** The project a computer's chat opens in, named on the chip (r2 N4). */
  project?: string
}

/**
 * One choice over the box (#994), as the chat of the target shows it: the project, the model, the
 * thinking mode, the work mode, the permissions. The host names it and opens its picker.
 */
export interface StartChoice {
  id: string
  label: string
  icon?: IconName
  /** What a screen reader says: the choice's name with its value («Модель: Оптимальная»). */
  accessibilityLabel?: string
  /** Not to be picked now: the list has not come (a computer still connecting). */
  disabled?: boolean
  onPress?: () => void
}

/** The tighter of the two usage windows, for the meter in the bar. */
export interface StartUsage {
  percent: number
  warn: boolean
}

/** A used-up window: which one, when Buff takes tasks again, and the computer to write to instead. */
export interface StartShut {
  when: string
  window: '5h' | 'week'
  /** A connected computer's name: the card offers to write to it. */
  computer?: string
}

/** The starters under the greeting: a tap puts the words into the box. */
export const START_IDEAS = ['plan', 'compare', 'write', 'script'] as const
export type StartIdea = (typeof START_IDEAS)[number]
const IDEA_KEY: Record<StartIdea, string> = {
  plan: 'start.ideaPlan',
  compare: 'start.ideaCompare',
  write: 'start.ideaWrite',
  script: 'start.ideaScript',
}

/** The bar over the start screen: the menu, the name, and the account's state or «Войти». */
function StartBar({
  usage,
  onMenu,
  onSignIn,
  onUsage,
  onNewChat,
}: {
  usage?: StartUsage
  onMenu?: () => void
  onSignIn?: () => void
  onUsage?: () => void
  onNewChat?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  return (
    <View
      style={{
        height: 56,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: theme.space(2),
        gap: theme.space(2),
        backgroundColor: theme.colors.background,
      }}
    >
      <IconButton icon="menu" label={t('start.menu')} onPress={onMenu} />
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Icon name="brain" size={20} color={theme.colors.primary} strokeWidth={2.25} />
        <Text variant="heading" accessibilityRole="header">
          Buff
        </Text>
      </View>
      {usage && <UsageMeter usage={usage} onPress={onUsage} />}
      {!onSignIn && <TopBarBell />}
      {onNewChat && <IconButton icon="pencil" label={t('start.newChat')} onPress={onNewChat} />}
      {onSignIn && (
        <Button variant="primary" size="sm" onPress={onSignIn}>
          {t('start.signIn')}
        </Button>
      )}
    </View>
  )
}

/** How much of the limit is gone: a short bar and the percent; a tap opens the usage. */
export function UsageMeter({ usage, onPress }: { usage: StartUsage; onPress?: () => void }) {
  const t = useT()
  const theme = useTheme()
  const c = theme.colors
  // Used up is «stopped», not «careful» (review m7).
  const color = usage.percent >= 100 ? c.destructive : usage.warn ? c.warning : c.primary
  const width = Math.max(0, Math.min(100, usage.percent))
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('start.usage', { percent: usage.percent })}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        height: 32,
        paddingHorizontal: 10,
        borderRadius: theme.radius.full,
        backgroundColor: c.muted,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <View style={{ width: 28, height: 4, borderRadius: 2, backgroundColor: c.border }}>
        <View style={{ width: `${width}%`, height: 4, borderRadius: 2, backgroundColor: color }} />
      </View>
      <Text variant="caption" tone="fg2">{`${usage.percent}%`}</Text>
    </Pressable>
  )
}

/** The greeting: the mark, the question, and for a guest one line of what the agent does. */
function Greeting({ guest }: { guest: boolean }) {
  const t = useT()
  const theme = useTheme()
  return (
    <View style={{ alignItems: 'center', gap: theme.space(3), paddingHorizontal: theme.space(6) }}>
      <View
        style={{
          width: 56,
          height: 56,
          borderRadius: 28,
          backgroundColor: theme.colors.brandSoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name="brain" size={28} color={theme.colors.primary} />
      </View>
      <Text variant="title" align="center">
        {t('start.greeting')}
      </Text>
      {guest && (
        <Text tone="muted" align="center">
          {t('start.lead')}
        </Text>
      )}
    </View>
  )
}

/** Nothing connected yet: the own computer, one quiet card, no account. */
/** «?» by «Подключить» (#1007): what connecting a computer is, in the documentation. */
function ConnectHelp({ onPress }: { onPress?: () => void }) {
  const t = useT()
  if (!onPress) return null
  return <IconButton icon="circleHelp" label={t('start.connectHelp')} size="sm" onPress={onPress} />
}

function ConnectCard({ onPress, onHelp }: { onPress?: () => void; onHelp?: () => void }) {
  const t = useT()
  const theme = useTheme()
  return (
    <View
      style={{
        paddingHorizontal: theme.space(4),
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.space(1),
      }}
    >
      <View style={{ flex: 1 }}>
        <Card tone="muted" onPress={onPress} accessibilityLabel={t('start.connectTitle')}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space(3) }}>
            <Icon name="qrCode" size={22} color={theme.colors.primary} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="label">{t('start.connectTitle')}</Text>
              <Text variant="caption" tone="muted">
                {t('start.connectText')}
              </Text>
            </View>
            <Icon name="chevronRight" size={18} color={theme.colors.mutedForeground} />
          </View>
        </Card>
      </View>
      <ConnectHelp onPress={onHelp} />
    </View>
  )
}

function Section({
  title,
  action,
  children,
}: {
  title: string
  action?: React.ReactNode
  children: React.ReactNode
}) {
  const theme = useTheme()
  return (
    <View style={{ gap: theme.space(2), paddingHorizontal: theme.space(4) }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 32 }}>
        <Text variant="label" tone="muted" style={{ flex: 1 }} accessibilityRole="header">
          {title}
        </Text>
        {action}
      </View>
      {children}
    </View>
  )
}

/** «На связи» → «на связи»: a status after the name's dot reads as part of the line. */
const lower = (s: string): string => (s ? s[0]!.toLowerCase() + s.slice(1) : s)

/**
 * A computer or install on the start screen (review m3): its name, its state in lower case and
 * what waits in it — the count in the accent, not an alarm red.
 */
function PlaceRow({ install, onPress }: { install: Install; onPress?: () => void }) {
  const t = useT()
  const live = install.status.kind === 'online'
  const waiting = install.attention > 0 ? [t('start.waiting', { n: install.attention })] : []
  return (
    <Row
      icon={installIcon(install)}
      title={install.name}
      subtitle={[lower(statusLabel(t, install.status)), ...waiting].join(' · ')}
      trailing={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {install.attention > 0 && <Badge tone="info">{install.attention}</Badge>}
          <StatusDot tone={statusTone(install.status)} pulse={live} />
        </View>
      }
      chevron
      onPress={onPress}
      lines={1}
    />
  )
}

/** A used-up limit over the box: which window, when it opens, and the computer to write to. */
function ShutCard({ shut, onUseComputer }: { shut: StartShut; onUseComputer?: () => void }) {
  const t = useT()
  const theme = useTheme()
  return (
    <View style={{ paddingHorizontal: theme.space(3) }}>
      <Card tone="muted">
        <View style={{ gap: theme.space(2) }}>
          <Text variant="label">
            {t(shut.window === 'week' ? 'start.limitWeek' : 'start.limit5h')}
          </Text>
          <Text variant="caption" tone="muted">
            {t('start.limitText', { when: shut.when })}
          </Text>
          {shut.computer && (
            <Button variant="outline" size="sm" leadingIcon="cpu" onPress={onUseComputer}>
              {t('start.writeTo', { name: shut.computer })}
            </Button>
          )}
        </View>
      </Card>
    </View>
  )
}

/**
 * The start screen. `installs` are the phone's connections other than Buff — computers and
 * team installs; `target` is who «send» goes to (none — a build with no account and nothing
 * connected: the chip connects a computer). With nothing connected a card offers to connect one;
 * with something connected the list opens it in a tap. `focus` changes — the box takes the focus.
 */
export function StartScreen({
  usage,
  guest,
  installs,
  attention = [],
  value,
  attachments = [],
  target,
  sending = false,
  blocked,
  focus,
  choices = [],
  refreshing,
  onRefresh,
  onChange,
  onIdea,
  onAttach,
  onRemoveAttachment,
  onPickTarget,
  onSend,
  onMenu,
  onSignIn,
  onUsage,
  onNewChat,
  onOpenInstall,
  onOpenItem,
  onConnect,
  onConnectHelp,
  onUseComputer,
  onDemo,
}: {
  usage?: StartUsage
  /** No account on this phone: the greeting says what the agent does. */
  guest: boolean
  installs: Install[]
  attention?: AttentionItem[]
  value: string
  attachments?: Attachment[]
  target?: StartTarget
  sending?: boolean
  /** Buff takes no new task now (a used-up limit): which window, when it opens. */
  blocked?: StartShut
  focus?: number
  /** The choices over the box, as the target's chat has them (#994). */
  choices?: StartChoice[]
  refreshing?: boolean
  onRefresh?: () => void
  onChange?: (text: string) => void
  onIdea?: (idea: StartIdea, words: string) => void
  onAttach?: () => void
  onRemoveAttachment?: (id: string) => void
  onPickTarget?: () => void
  onSend?: () => void
  onMenu?: () => void
  /** «Войти» in the bar: a build with accounts, nobody signed in. */
  onSignIn?: () => void
  onUsage?: () => void
  /** The pencil: shown while the box holds something to start over from. */
  onNewChat?: () => void
  onOpenInstall?: (id: string) => void
  onOpenItem?: (id: string) => void
  onConnect?: () => void
  /** «?» by «Подключить» (#1007): opens what connecting a computer is. */
  onConnectHelp?: () => void
  /** The used-up card's «Написать на …»: the host switches the target to the computer. */
  onUseComputer?: () => void
  /** «Посмотреть демо» under the connect card: a build that carries the demo (r2 N6). */
  onDemo?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  const toBuff = target?.id === 'buff'
  const shut = toBuff && !!blocked
  const icon: IconName = !target ? 'qrCode' : toBuff ? 'brain' : 'cpu'
  const to = !target
    ? t('start.connectComputer')
    : target.offline
      ? t('start.offlineName', { name: target.name })
      : target.project
        ? `${target.name} · ${target.project}`
        : target.name
  // A swipe to the right opens the menu, as its button does (#1010).
  const swipe = useDrawerSwipe('right', onMenu)
  return (
    <View style={{ flex: 1 }} {...swipe}>
      <StartBar
        {...(usage ? { usage } : {})}
        onMenu={onMenu}
        onSignIn={onSignIn}
        onUsage={onUsage}
        {...(value.trim() && onNewChat ? { onNewChat } : {})}
      />
      <Screen refreshing={refreshing} onRefresh={onRefresh}>
        <View
          style={{ gap: theme.space(5), paddingTop: theme.space(6), paddingBottom: theme.space(4) }}
        >
          <Greeting guest={guest} />
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: theme.space(2),
              paddingHorizontal: theme.space(4),
            }}
          >
            {START_IDEAS.map((idea) => (
              <Chip key={idea} onPress={() => onIdea?.(idea, t(`${IDEA_KEY[idea]}Text`))}>
                {t(IDEA_KEY[idea])}
              </Chip>
            ))}
          </View>
          {installs.length === 0 ? (
            <View style={{ gap: theme.space(1) }}>
              <ConnectCard onPress={onConnect} onHelp={onConnectHelp} />
              {onDemo && (
                <View style={{ alignItems: 'center' }}>
                  <Button variant="ghost" size="sm" leadingIcon="eye" onPress={onDemo}>
                    {t('start.demo')}
                  </Button>
                </View>
              )}
            </View>
          ) : (
            <Section
              // Team installs too: «Подключения» when not every one is a computer (r2 m9).
              title={t(
                installs.every((i) => i.kind === 'machine')
                  ? 'start.computers'
                  : 'start.connections',
              )}
              action={
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Button variant="ghost" size="sm" leadingIcon="plus" onPress={onConnect}>
                    {t('start.connect')}
                  </Button>
                  <ConnectHelp onPress={onConnectHelp} />
                </View>
              }
            >
              <RowGroup>
                {installs.map((install) => (
                  <PlaceRow
                    key={install.id}
                    install={install}
                    onPress={() => onOpenInstall?.(install.id)}
                  />
                ))}
              </RowGroup>
            </Section>
          )}
          {attention.length > 0 && (
            <Section title={t('start.attention')}>
              <RowGroup>
                {attention.map((item) => (
                  <AttentionRow key={item.id} item={item} onPress={() => onOpenItem?.(item.id)} />
                ))}
              </RowGroup>
            </Section>
          )}
        </View>
      </Screen>
      {shut && blocked && <ShutCard shut={blocked} onUseComputer={onUseComputer} />}
      {choices.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          // A horizontal list grows to fill the column by default: it takes its chips' height only.
          style={{ flexGrow: 0, flexShrink: 0 }}
          contentContainerStyle={{
            gap: theme.space(2),
            paddingHorizontal: theme.space(3),
            paddingTop: theme.space(2),
          }}
        >
          {choices.map((c) => (
            <ComposerChip
              key={c.id}
              {...(c.icon ? { icon: c.icon } : {})}
              label={c.label}
              chevron
              disabled={!!c.disabled}
              {...(c.accessibilityLabel ? { accessibilityLabel: c.accessibilityLabel } : {})}
              onPress={c.onPress}
            />
          ))}
        </ScrollView>
      )}
      <Composer
        value={value}
        attachments={attachments}
        sending={sending}
        blocked={shut}
        commands={false}
        {...(focus !== undefined ? { focusKey: focus } : {})}
        placeholder={
          shut && blocked
            ? t('start.limitPlaceholder', { when: blocked.when })
            : t('start.placeholder')
        }
        onChange={onChange}
        onAttach={onAttach}
        onRemoveAttachment={onRemoveAttachment}
        onSend={onSend}
        chips={
          <>
            <ComposerChip
              icon={icon}
              label={to}
              accent
              accessibilityLabel={target ? t('start.to', { name: to }) : to}
              onPress={onPickTarget}
            />
          </>
        }
      />
    </View>
  )
}
