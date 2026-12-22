/** @jsxRuntime automatic */
import { useState } from 'react'
import { View } from 'react-native'
import { Badge, type Tone } from '../../Badge.tsx'
import { Button } from '../../Button.tsx'
import { Choice } from '../../Choice.tsx'
import { Callout, EmptyState } from '../../Feedback.tsx'
import type { Install, InstallStatus } from '../../model.ts'
import { Row, RowGroup } from '../../Row.tsx'
import { ConfirmSheet, Sheet } from '../../Sheet.tsx'
import '../../strings/connections.ts'
import { Text } from '../../Text.tsx'
import { useT, useTheme } from '../../theme.tsx'
import { ListSkeleton } from '../cabinet/parts.tsx'
import {
  connectionForm,
  ConnectionFields,
  type ConnectionErrors,
  type ConnectionForm,
} from './connection-form.tsx'
import { Gutter, isLive, MachineShell } from './shell.tsx'

export type { ConnectionErrors, ConnectionForm, ConnectionPair } from './connection-form.tsx'

export type ConnectionStatus = 'connected' | 'disabled' | 'failed' | 'needs_auth' | 'pending'

/** One connection of the person — a service the agent may use, by an address or by a command. */
export interface ConnectionRow {
  name: string
  /** By an address (the default) or started by a command on the computer. */
  kind?: 'remote' | 'local'
  url?: string
  /** The names of the saved headers; their values are never shown. */
  headers?: string[]
  /** The program and its arguments. */
  command?: string[]
  cwd?: string
  /** The names of the saved environment variables; their values are never shown. */
  environment?: string[]
  enabled: boolean
  status: ConnectionStatus
  /** The service's own (drawing): shown, not changed. */
  managed: boolean
  /** Over the operator's limit: not connected while the earlier ones are. */
  over?: boolean
  /** The machine's Buff Code is too old to tell or change this connection's fields: not opened. */
  outdated?: boolean
  /** Its record in the settings file cannot be read (#1190): a form would wipe it — not opened. */
  unreadable?: boolean
}

const TONE: Record<ConnectionStatus, Tone> = {
  connected: 'ok',
  disabled: 'neutral',
  failed: 'crit',
  needs_auth: 'warn',
  pending: 'info',
}

const STATUS_KEY: Record<ConnectionStatus, string> = {
  connected: 'conn.statusConnected',
  disabled: 'conn.statusDisabled',
  failed: 'conn.statusFailed',
  needs_auth: 'conn.statusNeedsAuth',
  pending: 'conn.statusPending',
}

/**
 * The person's connections (#972: CO-04) — the services the agent may use: listed with what each
 * is doing now, switched, changed, removed. A connection is added on the computer or in the web
 * client; here its form shows the fields it really has (#1185).
 */
export function ConnectionsScreen({
  install,
  status,
  connections,
  loading = false,
  failed = false,
  check,
  onToggle,
  onSave,
  onRemove,
  onRetry,
  onMenu,
}: {
  install: Install
  status: InstallStatus
  connections: ConnectionRow[]
  loading?: boolean
  /** The list could not be read — an old machine has no such page. */
  failed?: boolean
  /** The form's errors in words; `editing` — the name of the connection being changed. */
  check?: (form: ConnectionForm, editing: string) => ConnectionErrors
  onToggle?: (name: string, enabled: boolean) => void
  /**
   * Saves the form. A host that answers with a promise keeps the sheet open, busy, until the
   * machine took the connection: refused, what was typed is still there (C1-29).
   */
  onSave?: (form: ConnectionForm, editing: string) => void | Promise<boolean>
  onRemove?: (name: string) => void
  onRetry?: () => void
  onMenu?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  const live = isLive(status)
  const [form, setForm] = useState<{
    value: ConnectionForm
    editing: ConnectionRow
    /** Whether the connection is on, as the form now says; applied by «Save». */
    on: boolean
    touched?: boolean
  } | null>(null)
  const [shown, setShown] = useState(false)
  const [saving, setSaving] = useState(false)
  const [removing, setRemoving] = useState<ConnectionRow | null>(null)
  const errors = form && check ? check(form.value, form.editing.name) : {}
  const invalid = Object.keys(errors).length > 0
  const set = (patch: Partial<ConnectionForm>) =>
    setForm((was) => (was ? { ...was, touched: true, value: { ...was.value, ...patch } } : was))
  const open = (editing: ConnectionRow) => {
    setShown(false)
    setForm({ value: connectionForm(editing), editing, on: editing.enabled })
  }
  return (
    <>
      <MachineShell install={install} status={status} title={t('conn.title')} onMenu={onMenu}>
        <View style={{ gap: theme.space(4), paddingVertical: theme.space(4) }}>
          <Gutter>
            <Text tone="fg2">{t('conn.lead')}</Text>
          </Gutter>
          {loading ? (
            <Gutter>
              <ListSkeleton rows={3} />
            </Gutter>
          ) : failed ? (
            <EmptyState
              icon="plug"
              title={t('conn.failed')}
              text={t('conn.failedText')}
              action={onRetry ? { label: t('common.retry'), onPress: onRetry } : undefined}
            />
          ) : connections.length === 0 ? (
            <EmptyState icon="plug" title={t('conn.empty')} text={t('conn.emptyText')} />
          ) : (
            <>
              <Gutter>
                <RowGroup>
                  {connections.map((c) => (
                    <Row
                      key={c.name}
                      icon="plug"
                      title={c.name}
                      subtitle={
                        c.managed
                          ? t('conn.managedHint')
                          : c.unreadable
                            ? t('conn.unreadableHint')
                            : c.outdated
                              ? t('conn.outdatedHint')
                              : c.kind === 'local'
                                ? (c.command ?? []).join(' ')
                                : (c.url ?? '')
                      }
                      lines={2}
                      trailing={
                        <Badge tone={c.over ? 'warn' : TONE[c.status]}>
                          {t(c.over ? 'conn.over' : STATUS_KEY[c.status])}
                        </Badge>
                      }
                      disabled={!live || c.managed || !!c.outdated || !!c.unreadable}
                      {...(c.managed || c.outdated || c.unreadable
                        ? {}
                        : { chevron: true, onPress: () => open(c) })}
                    />
                  ))}
                </RowGroup>
              </Gutter>
              {connections.some((c) => c.over) && (
                <Gutter>
                  <Callout tone="warn">{t('conn.overHint')}</Callout>
                </Gutter>
              )}
            </>
          )}
        </View>
      </MachineShell>
      {form && (
        <Sheet
          title={t('conn.editTitle')}
          onClose={() => setForm(null)}
          unsaved={!!form.touched}
          footer={
            <>
              <Button
                variant="primary"
                block
                loading={saving}
                onPress={() => {
                  if (saving) return
                  // The errors show once the person tried to save, not while they still type.
                  if (invalid) return setShown(true)
                  const done = () => {
                    // The switch is a field of the form: «Save» applies it with the rest.
                    if (form.on !== form.editing.enabled) onToggle?.(form.value.name, form.on)
                    setForm(null)
                  }
                  const saved = onSave?.(form.value, form.editing.name)
                  if (!saved) return done()
                  setSaving(true)
                  void saved.then((ok) => (setSaving(false), ok && done()))
                }}
              >
                {t('common.save')}
              </Button>
              <Button
                variant="ghost"
                block
                onPress={() => {
                  setRemoving(form.editing)
                  setForm(null)
                }}
              >
                {t('conn.remove')}
              </Button>
            </>
          }
        >
          <Choice
            multiple
            label={t('conn.enabled')}
            hint={t('conn.enabledHint')}
            picked={form.on}
            onPress={() => setForm({ ...form, touched: true, on: !form.on })}
          />
          <ConnectionFields value={form.value} errors={shown ? errors : {}} onChange={set} />
        </Sheet>
      )}
      {removing && (
        <ConfirmSheet
          title={t('conn.removeTitle', { name: removing.name })}
          text={t('conn.removeText')}
          confirmLabel={t('conn.remove')}
          destructive
          onConfirm={() => {
            onRemove?.(removing.name)
            setRemoving(null)
          }}
          onClose={() => setRemoving(null)}
        />
      )}
    </>
  )
}
