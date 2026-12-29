/** @jsxRuntime automatic */
import { useMemo, type ReactNode } from 'react'
import { View } from 'react-native'
import type { IconName } from '../../icons.ts'
import type { Install, InstallStatus } from '../../model.ts'
import { Callout } from '../../Feedback.tsx'
import '../../strings/account.ts'
import { Screen, TopBar } from '../../Screen.tsx'
import { Text } from '../../Text.tsx'
import { useT, useTheme, type NativeTheme } from '../../theme.tsx'
import { InstallBanner, NoInternetNote } from '../status.tsx'
import type { SessionOrigin } from './model.ts'
import { TopBarBell } from '../../NotificationsBell.tsx'
import { useDrawerSwipe } from '../../drawer-swipe.ts'
import { steady } from '../../steady.ts'

export type Translate = (key: string, vars?: Record<string, string | number>) => string

/** Every action of a machine section is live only while the service answers. */
export function isLive(status: InstallStatus): boolean {
  return status.kind === 'online'
}

export const ORIGIN_ICON: Record<SessionOrigin, IconName> = {
  window: 'appWindow',
  console: 'terminal',
  phone: 'smartphone',
  browser: 'globe',
  device: 'monitorSmartphone',
}

const ORIGIN_KEY: Record<SessionOrigin, string> = {
  window: 'buffcode.originWindow',
  console: 'buffcode.originConsole',
  phone: 'buffcode.originPhone',
  browser: 'buffcode.originBrowser',
  device: 'buffcode.originDevice',
}

/** The origin in a list's line; `noun` — as the value of «Started from» in the session's details. */
export function originLabel(t: Translate, origin: SessionOrigin, noun = false): string {
  return t(noun && origin === 'device' ? 'buffcode.originDeviceNoun' : ORIGIN_KEY[origin])
}

// A chat being written draws its frame's body several times a second, not the frame (#1303).
const Bar = steady(TopBar)
const Banner = steady(InstallBanner)

/**
 * The frame of every Buff Code machine screen: the top bar (the menu, and back
 * inside a section), the status banner, then the body. `scroll={false}` for screens that own
 * their scrolling (a timeline, a terminal).
 */
export function MachineShell({
  install,
  status,
  title,
  mark,
  subtitle,
  onBack,
  onMenu,
  onRepair,
  actions,
  footer,
  scroll = true,
  padded = false,
  refreshing,
  onRefresh,
  fill,
  writes = false,
  children,
}: {
  install: Install
  status: InstallStatus
  title: string
  /** Before the title: a chat's own icon (#1241). */
  mark?: ReactNode
  subtitle?: string
  onBack?: () => void
  /** Opens the navigation drawer (the hamburger); inside a section it stands before «back». */
  onMenu?: () => void
  onRepair?: () => void
  actions?: ReactNode
  footer?: ReactNode
  scroll?: boolean
  padded?: boolean
  /** Pull to refresh, as `Screen` takes it. */
  refreshing?: boolean
  onRefresh?: () => void
  fill?: boolean
  /** The screen has a box for a message: without internet the message is what waits (#1292). */
  writes?: boolean
  children: ReactNode
}) {
  // A screen with the menu opens it by a swipe to the right too (#1010); one with «back» does not:
  // there the swipe is the system's way back.
  const swipe = useDrawerSwipe('right', onBack ? undefined : onMenu)
  const inside = !!onBack
  const buttons = useMemo(
    () =>
      inside ? (
        actions
      ) : (
        <>
          {actions}
          <TopBarBell />
        </>
      ),
    [inside, actions],
  )
  return (
    <View style={{ flex: 1 }} {...swipe}>
      <Bar
        title={title}
        mark={mark}
        subtitle={subtitle ?? install.name}
        // A root page is never without the menu's button.
        onMenu={onMenu ?? (onBack ? undefined : () => undefined)}
        onBack={onBack}
        actions={buttons}
      />
      <Screen
        scroll={scroll}
        footer={footer}
        padded={padded}
        refreshing={refreshing}
        onRefresh={onRefresh}
        fill={fill}
      >
        <Banner status={status} onRepair={onRepair} />
        {install.noInternet && isLive(status) && <NoInternetNote writes={writes} />}
        {install.reading && isLive(status) && <ReadingBanner />}
        {children}
      </Screen>
    </View>
  )
}

/** A cloud machine in its reading period (#964): live, yet nothing new can be asked of a model. */
function ReadingBanner() {
  const t = useT()
  const theme = useTheme()
  return (
    <View style={{ padding: theme.space(3), paddingBottom: 0 }}>
      <Callout tone="info" icon="eye" title={t('cloud.readingTitle')}>
        {t('cloud.readingText')}
      </Callout>
    </View>
  )
}

/** A section of a scrolling screen with the standard side gutter. */
export function Gutter({ children, gap }: { children: ReactNode; gap?: number }) {
  const theme = useTheme()
  return (
    <View style={{ paddingHorizontal: theme.space(4), gap: gap ?? theme.space(3) }}>
      {children}
    </View>
  )
}

/** A small uppercase caption over a block. */
export function Eyebrow({ children }: { children: string }) {
  return (
    <Text variant="caption" tone="muted" style={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
      {children}
    </Text>
  )
}

/** The grey placeholder rows of a loading list. */
export function skeletonRows(theme: NativeTheme, count: number): ReactNode {
  return (
    <View style={{ gap: theme.space(3), paddingHorizontal: theme.space(4) }}>
      {Array.from({ length: count }, (_, i) => (
        <View
          key={i}
          style={{
            height: 64,
            borderRadius: theme.radius.lg,
            backgroundColor: theme.colors.muted2,
            opacity: 1 - i * 0.15,
          }}
        />
      ))}
    </View>
  )
}
