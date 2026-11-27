/** @jsxRuntime automatic */
import { useState } from 'react'
import { View } from 'react-native'
import { Button } from '../../Button.tsx'
import { EmptyState } from '../../Feedback.tsx'
import { Row, RowGroup } from '../../Row.tsx'
import { Screen, TopBar } from '../../Screen.tsx'
import { ConfirmSheet } from '../../Sheet.tsx'
import { Text } from '../../Text.tsx'
import { useT, useTheme } from '../../theme.tsx'
import { ListSkeleton } from '../cabinet/parts.tsx'

/** One device of the account, as the host words it. */
export interface DeviceRow {
  id: string
  /** As the device named itself; empty — it did not. */
  name: string
  /** A Buff Code program on a computer, not a browser or an app. */
  buffcode: boolean
  /** «Последняя активность: вчера» */
  lastSeen: string
  /** «Вход: 12 ноября» */
  since: string
  /** The device this screen is on. */
  mine: boolean
}

/**
 * The account's devices (#972: R13-01, L-03): every browser and app paired with the person's
 * cloud machine and every Buff Code signed in to the account — each can be signed out, and so
 * can all of them at once. A device signed out elsewhere learns it when it next asks.
 */
export function DevicesScreen({
  devices,
  loading = false,
  failed = false,
  busy = false,
  onRetry,
  onSignOut,
  onSignOutAll,
  onBack,
}: {
  devices: DeviceRow[]
  loading?: boolean
  /** The list could not be read: a line and «Повторить». */
  failed?: boolean
  /** A sign-out is on its way: the buttons wait. */
  busy?: boolean
  onRetry?: () => void
  /** One device; `mine` — this one: the host signs the app out. */
  onSignOut?: (device: DeviceRow) => void
  onSignOutAll?: () => void
  onBack?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  const [asked, setAsked] = useState<DeviceRow | 'all' | null>(null)
  const nameOf = (d: DeviceRow) => d.name || t(d.buffcode ? 'devices.buffcode' : 'devices.unnamed')
  return (
    <>
      <TopBar title={t('devices.title')} onBack={onBack} />
      <Screen padded>
        <View style={{ gap: theme.space(5), paddingTop: theme.space(2) }}>
          <Text tone="fg2">{t('devices.lead')}</Text>
          {loading ? (
            <ListSkeleton rows={3} />
          ) : failed ? (
            <EmptyState
              icon="wifiOff"
              title={t('devices.failed')}
              action={onRetry ? { label: t('common.retry'), onPress: onRetry } : undefined}
            />
          ) : devices.length === 0 ? (
            <EmptyState icon="monitorSmartphone" title={t('devices.empty')} />
          ) : (
            <RowGroup>
              {devices.map((d) => (
                <Row
                  key={d.id}
                  icon={d.buffcode ? 'appWindow' : 'monitorSmartphone'}
                  // What the device is stands with its name, and the lines under it are not cut
                  // (C1-30, C2-10, C3-07): beside the button, a badge squeezed them.
                  title={
                    !d.mine && d.buffcode && d.name
                      ? `${d.name} · ${t('devices.buffcodeShort')}`
                      : nameOf(d)
                  }
                  lines={2}
                  subtitle={d.mine ? `${t('devices.this')}\n${d.lastSeen}` : d.lastSeen}
                  subtitleLines={3}
                  footnote={d.since}
                  actions={
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      accessibilityLabel={t('devices.signOutOn', { name: nameOf(d) })}
                      onPress={() => setAsked(d)}
                    >
                      {t('account.signOut')}
                    </Button>
                  }
                />
              ))}
            </RowGroup>
          )}
          {!loading && !failed && devices.length > 0 && (
            <View style={{ gap: theme.space(2) }}>
              <Button variant="outline" block disabled={busy} onPress={() => setAsked('all')}>
                {t('devices.all')}
              </Button>
              <Text variant="caption" tone="muted" align="center">
                {t('devices.allHint')}
              </Text>
            </View>
          )}
        </View>
      </Screen>
      {asked === 'all' && (
        <ConfirmSheet
          title={t('devices.allTitle')}
          text={t('devices.allText')}
          confirmLabel={t('devices.all')}
          destructive
          onConfirm={() => (setAsked(null), onSignOutAll?.())}
          onClose={() => setAsked(null)}
        />
      )}
      {asked && asked !== 'all' && (
        <ConfirmSheet
          title={t(asked.mine ? 'devices.mineTitle' : 'devices.oneTitle', { name: nameOf(asked) })}
          text={t(asked.mine ? 'account.signOutHint' : 'devices.oneText')}
          confirmLabel={t('account.signOut')}
          destructive
          onConfirm={() => {
            const device = asked
            setAsked(null)
            onSignOut?.(device)
          }}
          onClose={() => setAsked(null)}
        />
      )}
    </>
  )
}
