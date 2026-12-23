/** @jsxRuntime automatic */
import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { Button } from '../../Button.tsx'
import { Card, KeyValue } from '../../Card.tsx'
import { ProgressBar } from '../../Download.tsx'
import { Callout, EmptyState } from '../../Feedback.tsx'
import type { IconName } from '../../icons.ts'
import type { CloudState, Install } from '../../model.ts'
import type { CloudSubscription, CloudUsage, CloudWindow } from '../../../shared/cloud-model.ts'
import { Row, RowGroup, SectionTitle } from '../../Row.tsx'
import { Screen, TopBar } from '../../Screen.tsx'
import { Text } from '../../Text.tsx'
import { useT, useTheme } from '../../theme.tsx'
import { InstallRow } from '../home.tsx'

type T = (key: string, vars?: Record<string, string | number>) => string

/** The signed-in section of the settings: who is signed in, their cloud machine, the way out. */
export function AccountScreen({
  login,
  machine,
  onOpenMachine,
  onUsage,
  onDevices,
  onSignOut,
  onDelete,
  onBack,
}: {
  login: string
  /** The cloud machine as the Home list shows it. */
  machine?: Install
  onOpenMachine?: () => void
  onUsage?: () => void
  /** The account's devices (#972); absent — an old build of the host without that page. */
  onDevices?: () => void
  onSignOut?: () => void
  /** «Удалить аккаунт» (#764, Apple 5.1.1(v)): the deletion's screen. */
  onDelete?: () => void
  onBack?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  return (
    <>
      <TopBar title={t('account.title')} onBack={onBack} />
      <Screen padded>
        <View style={{ gap: theme.space(5), paddingTop: theme.space(2) }}>
          <Card>
            <KeyValue label={t('account.signedInAs')} value={login} />
          </Card>
          <RowGroup title={t('account.machine')}>
            {machine ? <InstallRow install={machine} onPress={onOpenMachine} /> : null}
            <Row
              icon="zap"
              title={t('account.usage')}
              subtitle={t('account.usageHint')}
              chevron
              onPress={onUsage}
            />
            {onDevices && (
              <Row
                icon="monitorSmartphone"
                title={t('account.devices')}
                subtitle={t('account.devicesHint')}
                chevron
                onPress={onDevices}
              />
            )}
          </RowGroup>
          <View style={{ gap: theme.space(2) }}>
            <Button variant="outline" block onPress={onSignOut}>
              {t('account.signOut')}
            </Button>
            <Text variant="caption" tone="muted" align="center">
              {t('account.signOutHint')}
            </Text>
            {onDelete && (
              <Button variant="ghost" block onPress={onDelete}>
                {t('account.delete')}
              </Button>
            )}
          </View>
        </View>
      </Screen>
    </>
  )
}

const STATE_ICON: Record<CloudState, IconName> = {
  waking: 'brain',
  noSubscription: 'brain',
  blocked: 'lock',
  failed: 'alertTriangle',
  silent: 'wifiOff',
}

/** «0:42» since a moment, ticking each second; undefined — no moment given. */
function useElapsed(since: number | undefined): string | undefined {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (since === undefined) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [since])
  if (since === undefined) return undefined
  const s = Math.max(0, Math.floor((now - since) / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/**
 * The cloud machine while it is not live: what is going on and what the person can do. Waking
 * needs nothing — the screen is replaced by the machine once it answers.
 */
export function CloudStateScreen({
  name,
  state,
  since,
  onRetry,
  onUsage,
  onMenu,
  onBack,
}: {
  name: string
  state: CloudState
  /** When the machine began to start (ms): the screen counts the wait (FL-08). */
  since?: number
  /** Start the machine again: offered when it failed or fell silent. */
  onRetry?: () => void
  onUsage?: () => void
  onMenu?: () => void
  onBack?: () => void
}) {
  const t = useT()
  const again = state === 'failed' || state === 'silent'
  const waited = useElapsed(state === 'waking' ? since : undefined)
  return (
    <>
      <TopBar title={name} subtitle={t('cloud.kind')} onMenu={onMenu} onBack={onBack} />
      <Screen scroll={false}>
        <EmptyState
          icon={STATE_ICON[state]}
          title={t(`cloud.${state}Title`)}
          text={
            waited
              ? `${t(`cloud.${state}Text`)}\n${t('cloud.wakingFor', { time: waited })}`
              : t(`cloud.${state}Text`)
          }
          loading={state === 'waking'}
          {...(again && onRetry
            ? { action: { label: t('common.retry'), icon: 'refreshCw', onPress: onRetry } }
            : {})}
        />
        {onUsage && state !== 'waking' && (
          <View style={{ alignItems: 'center', paddingBottom: 24 }}>
            <Button variant="ghost" leadingIcon="zap" onPress={onUsage}>
              {t('account.usage')}
            </Button>
          </View>
        )}
      </Screen>
    </>
  )
}

export type { CloudSubscription, CloudUsage, CloudWindow }

function subscriptionLine(t: T, s: CloudSubscription): string {
  if (s.status === 'active') {
    return s.until ? t('cloudusage.activeUntil', { date: s.until }) : t('cloudusage.active')
  }
  if (s.status === 'grace') {
    return s.until ? t('cloudusage.endedOn', { date: s.until }) : t('cloudusage.ended')
  }
  return t(s.status === 'blocked' ? 'cloudusage.blocked' : 'cloudusage.none')
}

const WINDOW_KEY = { '5h': 'cloudusage.window5h', week: 'cloudusage.windowWeek' } as const

function WindowCard({ window }: { window: CloudWindow }) {
  const t = useT()
  const theme = useTheme()
  const used = t('cloudusage.used', { percent: window.percent })
  return (
    <Card>
      <View style={{ gap: theme.space(2) }}>
        <Text variant="label">{t(WINDOW_KEY[window.id])}</Text>
        <ProgressBar value={window.percent / 100} />
        <Text variant="caption" tone="muted">
          {window.resets
            ? `${used} · ${t(window.resetsToday ? 'cloudusage.resetsAt' : 'cloudusage.resets', { time: window.resets })}`
            : used}
        </Text>
      </View>
    </Card>
  )
}

/** The cloud machine's usage: the subscription, its two windows in percent, the disk warning. */
export function CloudUsageScreen({
  usage,
  loading = false,
  failed = false,
  refreshing,
  onRefresh,
  onPlans,
  onBack,
}: {
  /** Absent while the first answer is on its way (or did not come). */
  usage?: CloudUsage
  /** No subscription in force (#994, review M9): what one gives — the host opens its sheet. */
  onPlans?: () => void
  loading?: boolean
  failed?: boolean
  refreshing?: boolean
  onRefresh?: () => void
  onBack?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  const s = usage?.subscription
  return (
    <>
      <TopBar title={t('account.usage')} onBack={onBack} />
      {!usage ? (
        <Screen scroll={false}>
          {failed ? (
            <EmptyState
              icon="wifiOff"
              title={t('cloudusage.failedTitle')}
              text={t('cloudusage.failedText')}
              action={{ label: t('common.retry'), icon: 'refreshCw', onPress: onRefresh }}
            />
          ) : (
            <EmptyState icon="zap" title={t('account.usage')} loading={loading} />
          )}
        </Screen>
      ) : (
        <Screen padded refreshing={refreshing} onRefresh={onRefresh}>
          <View style={{ gap: theme.space(4), paddingTop: theme.space(2) }}>
            {failed && <Callout tone="warn">{t('cloudusage.failedText')}</Callout>}
            {usage.diskWarning !== undefined && (
              <Callout tone="warn" title={t('cloudusage.diskTitle')}>
                {t('cloudusage.diskText', { percent: usage.diskWarning })}
              </Callout>
            )}
            <Card>
              <View style={{ gap: theme.space(1) }}>
                <Text variant="label">
                  {s?.plan
                    ? `${t('cloudusage.subscription')} · ${s.plan}`
                    : t('cloudusage.subscription')}
                </Text>
                <Text tone="muted">{subscriptionLine(t, usage.subscription)}</Text>
              </View>
            </Card>
            {s?.status === 'none' && <Callout tone="info">{t('cloud.noSubscriptionText')}</Callout>}
            {(s?.status === 'none' || s?.status === 'grace') && onPlans && (
              <Button variant="primary" block onPress={onPlans}>
                {t('cloudusage.plans')}
              </Button>
            )}
            {s?.status === 'grace' && (
              <Callout tone="info" icon="eye" title={t('cloud.readingTitle')}>
                {t('cloud.readingText')}
              </Callout>
            )}
            {s?.status === 'blocked' && <Callout tone="crit">{t('cloud.blockedText')}</Callout>}
            <View style={{ gap: theme.space(2) }}>
              <SectionTitle>{t('cloudusage.windows')}</SectionTitle>
              {usage.windows.length === 0 ? (
                <Text tone="muted">{t('cloudusage.noWindows')}</Text>
              ) : (
                usage.windows.map((w) => <WindowCard key={w.id} window={w} />)
              )}
              {usage.windows.length > 0 && (usage.carryPct ?? 0) > 0 && (
                <Text variant="caption" tone="muted">
                  {t('cloudusage.carry', { percent: usage.carryPct ?? 0 })}
                </Text>
              )}
            </View>
          </View>
        </Screen>
      )}
    </>
  )
}
