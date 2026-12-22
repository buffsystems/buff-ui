/** @jsxRuntime automatic */
// Claude Code of the paired computer (autonomous-dev/cloud-front#1174): whether it is installed and
// signed in, by what and until when; the limits of its plan — a plan may have no 5-hour window, or
// name none; its sessions running on the computer outside Buff Code — to continue one as a chat or
// to stop it. The state's words come from the computer (the same the Buff Code window shows); no
// sign-in is offered here: one signs in to Claude Code in Claude Code.
import '../../strings/claude.ts'
import { useState } from 'react'
import { View } from 'react-native'
import { Badge, toneColors, type Tone } from '../../Badge.tsx'
import { Button, IconButton } from '../../Button.tsx'
import { Card } from '../../Card.tsx'
import { ProgressBar } from '../../Download.tsx'
import { Callout, EmptyState } from '../../Feedback.tsx'
import { Icon } from '../../Icon.tsx'
import type { IconName } from '../../icons.ts'
import type { Install, InstallStatus } from '../../model.ts'
import { SectionTitle } from '../../Row.tsx'
import { ConfirmSheet } from '../../Sheet.tsx'
import { Text } from '../../Text.tsx'
import { useT, useTheme } from '../../theme.tsx'
import { Gutter, MachineShell } from './shell.tsx'

export type ClaudeCodeState = 'missing' | 'signed-out' | 'signed-in'

export interface ClaudeCodeWindow {
  id: string
  label: string
  usedPct: number
  /** «израсходовано 12 %». */
  used: string
  /** «обновится через 2 ч 30 мин», or that the spending has not started. */
  reset: string
  tone: 'ok' | 'low' | 'exhausted'
}

/** Claude Code as the computer words it, in the phone's language. */
export interface ClaudeCodeView {
  state: ClaudeCodeState
  /** «Вход выполнен · план max», or what is missing and what to do. */
  line: string
  version?: string
  /** «Вход действует до …». */
  expires?: string
  /** What needs the person: the sign-in expires soon. */
  warn: readonly string[]
  /** What is worth knowing: requests are billed to an API key. */
  notes: readonly string[]
  windows: readonly ClaudeCodeWindow[]
  /** How Buff Code runs Claude Code, and that it never reads its sign-in. */
  about: string
}

/** A Claude Code session running on the computer outside Buff Code. */
export interface ClaudeSessionRow {
  pid: number
  session: string
  name: string
  directory: string
  busy: boolean
}

const STATE: Record<ClaudeCodeState, { icon: IconName; tone: Tone }> = {
  'signed-in': { icon: 'checkCircle', tone: 'ok' },
  'signed-out': { icon: 'alertTriangle', tone: 'warn' },
  missing: { icon: 'info', tone: 'neutral' },
}
const BAR = { ok: undefined, low: 'warn', exhausted: 'crit' } as const

function WindowCard({ window }: { window: ClaudeCodeWindow }) {
  const theme = useTheme()
  return (
    <Card>
      <View style={{ gap: theme.space(2) }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: theme.space(2) }}>
          <Text variant="label" style={{ flex: 1 }}>
            {window.label}
          </Text>
          <Text variant="label" tone={window.tone === 'ok' ? 'fg2' : 'fg'}>
            {`${window.usedPct} %`}
          </Text>
        </View>
        <ProgressBar value={window.usedPct / 100} tone={BAR[window.tone]} />
        <Text variant="caption" tone="muted">
          {`${window.used} · ${window.reset}`}
        </Text>
      </View>
    </Card>
  )
}

function SessionCard({
  row,
  disabled,
  busy,
  onContinue,
  onStop,
}: {
  row: ClaudeSessionRow
  disabled: boolean
  /** Which of its actions is on its way. */
  busy?: 'continue' | 'stop'
  onContinue?: () => void
  onStop?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  return (
    <Card>
      <View style={{ gap: theme.space(3) }}>
        <View style={{ gap: theme.space(1) }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space(2) }}>
            <Text variant="label" numberOfLines={1} style={{ flexShrink: 1 }}>
              {row.name}
            </Text>
            <Badge tone={row.busy ? 'info' : 'neutral'}>
              {t(row.busy ? 'claude.working' : 'claude.waiting')}
            </Badge>
          </View>
          <Text variant="caption" tone="muted" numberOfLines={1} ellipsizeMode="middle">
            {row.directory}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space(2) }}>
          <Button
            size="sm"
            variant="outline"
            loading={busy === 'continue'}
            disabled={disabled}
            onPress={onContinue}
          >
            {t('claude.continue')}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            loading={busy === 'stop'}
            disabled={disabled}
            onPress={onStop}
          >
            {t('claude.stop')}
          </Button>
        </View>
      </View>
    </Card>
  )
}

export function ClaudeCodeScreen({
  install,
  status,
  view,
  sessions,
  loading = false,
  failed = false,
  refreshing = false,
  acting,
  onRefresh,
  onContinue,
  onStop,
  onMenu,
  onBack,
}: {
  install: Install
  status: InstallStatus
  /** Absent while the first answer is on its way (or did not come). */
  view?: ClaudeCodeView
  /** Absent — not read yet; the block is not drawn. */
  sessions?: readonly ClaudeSessionRow[]
  loading?: boolean
  failed?: boolean
  refreshing?: boolean
  /** The session an action of which is on its way: the other actions wait. */
  acting?: { pid: number; what: 'continue' | 'stop' }
  /** Ask Claude Code again: the sign-in and the limits as they are now. */
  onRefresh?: () => void
  onContinue?: (row: ClaudeSessionRow) => void
  onStop?: (row: ClaudeSessionRow) => void
  onMenu?: () => void
  onBack?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  const [stopping, setStopping] = useState<ClaudeSessionRow | null>(null)
  const state = view ? STATE[view.state] : undefined
  return (
    <MachineShell
      install={install}
      status={status}
      title={t('claude.title')}
      onBack={onBack}
      onMenu={onMenu}
      scroll={!!view}
      refreshing={refreshing}
      onRefresh={view ? onRefresh : undefined}
      actions={
        view && onRefresh ? (
          <IconButton
            icon="refreshCw"
            label={t('claude.refresh')}
            disabled={refreshing}
            onPress={onRefresh}
          />
        ) : undefined
      }
    >
      {!view || !state ? (
        failed ? (
          <EmptyState
            icon="wifiOff"
            title={t('claude.failedTitle')}
            text={t('claude.failedText')}
            action={{ label: t('common.retry'), icon: 'refreshCw', onPress: onRefresh }}
          />
        ) : (
          <EmptyState icon="terminal" title={t('claude.title')} loading={loading} />
        )
      ) : (
        <View style={{ paddingTop: theme.space(3), paddingBottom: theme.space(6) }}>
          <Gutter gap={theme.space(4)}>
            {failed && <Callout tone="warn">{t('claude.failedText')}</Callout>}
            <Card>
              <View style={{ flexDirection: 'row', gap: theme.space(3) }}>
                <View style={{ paddingTop: 2 }}>
                  <Icon name={state.icon} size={20} color={toneColors(theme, state.tone).dot} />
                </View>
                <View style={{ flex: 1, gap: theme.space(1) }}>
                  <Text variant="label">{view.line}</Text>
                  {view.expires && (
                    <Text variant="caption" tone="muted">
                      {view.expires}
                    </Text>
                  )}
                  {view.version && (
                    <Text variant="caption" tone="muted">
                      {view.version}
                    </Text>
                  )}
                </View>
              </View>
            </Card>
            {view.warn.map((text) => (
              <Callout key={text} tone="warn">
                {text}
              </Callout>
            ))}
            {view.notes.map((text) => (
              <Callout key={text} tone="info">
                {text}
              </Callout>
            ))}
            {view.state === 'signed-in' && (
              <View style={{ gap: theme.space(2) }}>
                <SectionTitle>{t('claude.limits')}</SectionTitle>
                {view.windows.length === 0 ? (
                  <Text tone="muted" style={{ paddingHorizontal: theme.space(4) }}>
                    {t('claude.noLimits')}
                  </Text>
                ) : (
                  view.windows.map((window) => <WindowCard key={window.id} window={window} />)
                )}
              </View>
            )}
            {view.state !== 'missing' && sessions && (
              <View style={{ gap: theme.space(2) }}>
                <SectionTitle>{t('claude.sessions')}</SectionTitle>
                {sessions.length === 0 ? (
                  <Text tone="muted" style={{ paddingHorizontal: theme.space(4) }}>
                    {t('claude.noSessions')}
                  </Text>
                ) : (
                  sessions.map((row) => (
                    <SessionCard
                      key={row.pid}
                      row={row}
                      disabled={acting !== undefined}
                      {...(acting?.pid === row.pid ? { busy: acting.what } : {})}
                      onContinue={() => onContinue?.(row)}
                      onStop={() => setStopping(row)}
                    />
                  ))
                )}
              </View>
            )}
            <Text variant="caption" tone="muted">
              {view.about}
            </Text>
          </Gutter>
        </View>
      )}
      {stopping && (
        <ConfirmSheet
          title={t('claude.stopTitle')}
          text={t('claude.stopText', { directory: stopping.directory })}
          confirmLabel={t('claude.stop')}
          destructive
          onConfirm={() => {
            const row = stopping
            setStopping(null)
            onStop?.(row)
          }}
          onClose={() => setStopping(null)}
        />
      )}
    </MachineShell>
  )
}
