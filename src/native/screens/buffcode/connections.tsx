/** @jsxRuntime automatic */
import { useState } from 'react'
import { View } from 'react-native'
import { Badge, type Tone } from '../../Badge.tsx'
import { Button } from '../../Button.tsx'
import { Choice } from '../../Choice.tsx'
import { Callout, EmptyState } from '../../Feedback.tsx'
import { Field, Input } from '../../Field.tsx'
import type { Install, InstallStatus } from '../../model.ts'
import { Row, RowGroup } from '../../Row.tsx'
import { ConfirmSheet, Sheet } from '../../Sheet.tsx'
import '../../strings/connections.ts'
import { Text } from '../../Text.tsx'
import { useT, useTheme } from '../../theme.tsx'
import { ListSkeleton } from '../cabinet/parts.tsx'
import { Gutter, isLive, MachineShell } from './shell.tsx'

export type ConnectionStatus = 'connected' | 'disabled' | 'failed' | 'needs_auth' | 'pending'

/** One connection of the person — a remote service the agent may use. */
export interface ConnectionRow {
  name: string
  url?: string
  enabled: boolean
  status: ConnectionStatus
  /** The service's own (drawing): shown, not changed. */
  managed: boolean
  /** A header is saved; its value is never shown. */
  hasHeader?: boolean
  /** Over the operator's limit: not connected while the earlier ones are. */
  over?: boolean
}

/** What the form holds; the host checks it and says what is wrong, in words. */
export interface ConnectionForm {
  name: string
  url: string
  headerName: string
  headerValue: string
  dropHeader: boolean
}

export type ConnectionErrors = Partial<Record<'name' | 'url' | 'header', string>>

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

const EMPTY: ConnectionForm = {
  name: '',
  url: '',
  headerName: '',
  headerValue: '',
  dropHeader: false,
}

/**
 * The person's connections (#972: CO-04) — the remote services the agent may use: listed with
 * what each is doing now, switched, added, changed, removed. The web client has had the page;
 * on the phone the list could only be read, inside a chat's details.
 */
export function ConnectionsScreen({
  install,
  status,
  connections,
  loading = false,
  failed = false,
  max,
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
  /** How many of the person's own connections the machine takes; absent — no limit told. */
  max?: number
  /** The form's errors in words; `editing` — the name of the connection being changed. */
  check?: (form: ConnectionForm, editing?: string) => ConnectionErrors
  onToggle?: (name: string, enabled: boolean) => void
  /**
   * Saves the form. A host that answers with a promise keeps the sheet open, busy, until the
   * machine took the connection: refused, what was typed is still there (C1-29).
   */
  onSave?: (form: ConnectionForm, editing?: string) => void | Promise<boolean>
  onRemove?: (name: string) => void
  onRetry?: () => void
  onMenu?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  const live = isLive(status)
  const [form, setForm] = useState<{
    value: ConnectionForm
    editing?: ConnectionRow
    /** Whether the connection is on, as the form now says; applied by «Save». */
    on?: boolean
    touched?: boolean
  } | null>(null)
  const [shown, setShown] = useState(false)
  const [saving, setSaving] = useState(false)
  const [removing, setRemoving] = useState<ConnectionRow | null>(null)
  const own = connections.filter((c) => !c.managed)
  const full = max !== undefined && own.length >= max
  const errors = form && check ? check(form.value, form.editing?.name) : {}
  const invalid = Object.keys(errors).length > 0
  const set = (patch: Partial<ConnectionForm>) =>
    setForm((was) => (was ? { ...was, touched: true, value: { ...was.value, ...patch } } : was))
  const open = (editing?: ConnectionRow) => {
    setShown(false)
    setForm({
      value: editing ? { ...EMPTY, name: editing.name, url: editing.url ?? '' } : EMPTY,
      ...(editing ? { editing, on: editing.enabled } : {}),
    })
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
          ) : (
            <>
              <Gutter>
                <RowGroup>
                  {connections.map((c) => (
                    <Row
                      key={c.name}
                      icon="plug"
                      title={c.name}
                      subtitle={c.managed ? t('conn.managedHint') : (c.url ?? '')}
                      lines={2}
                      trailing={
                        <Badge tone={c.over ? 'warn' : TONE[c.status]}>
                          {t(c.over ? 'conn.over' : STATUS_KEY[c.status])}
                        </Badge>
                      }
                      disabled={!live || c.managed}
                      {...(c.managed ? {} : { chevron: true, onPress: () => open(c) })}
                    />
                  ))}
                </RowGroup>
              </Gutter>
              {connections.some((c) => c.over) && (
                <Gutter>
                  <Callout tone="warn">{t('conn.overHint')}</Callout>
                </Gutter>
              )}
              <Gutter gap={theme.space(2)}>
                <Button
                  variant="outline"
                  block
                  leadingIcon="plus"
                  disabled={!live || full}
                  onPress={() => open()}
                >
                  {t('conn.addButton')}
                </Button>
                {full && (
                  <Text variant="caption" tone="muted" align="center">
                    {t('conn.full', { max: max ?? 0 })}
                  </Text>
                )}
              </Gutter>
            </>
          )}
        </View>
      </MachineShell>
      {form && (
        <Sheet
          title={t(form.editing ? 'conn.editTitle' : 'conn.addTitle')}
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
                    if (form.editing && form.on !== undefined && form.on !== form.editing.enabled)
                      onToggle?.(form.value.name, form.on)
                    setForm(null)
                  }
                  const saved = onSave?.(form.value, form.editing?.name)
                  if (!saved) return done()
                  setSaving(true)
                  void saved.then((ok) => (setSaving(false), ok && done()))
                }}
              >
                {t(form.editing ? 'common.save' : 'conn.add')}
              </Button>
              {form.editing && (
                <Button
                  variant="ghost"
                  block
                  onPress={() => {
                    setRemoving(form.editing ?? null)
                    setForm(null)
                  }}
                >
                  {t('conn.remove')}
                </Button>
              )}
            </>
          }
        >
          {form.editing ? (
            <Choice
              multiple
              label={t('conn.enabled')}
              hint={t('conn.enabledHint')}
              picked={form.on ?? form.editing.enabled}
              onPress={() =>
                setForm({ ...form, touched: true, on: !(form.on ?? form.editing!.enabled) })
              }
            />
          ) : (
            <Text tone="fg2">{t('conn.addLead')}</Text>
          )}
          <Field
            label={t('conn.name')}
            hint={t('conn.nameHint')}
            {...(shown && errors.name ? { error: errors.name } : {})}
          >
            <Input
              value={form.value.name}
              onChangeText={(name) => set({ name })}
              autoCapitalize="none"
              autoCorrect={false}
              invalid={shown && !!errors.name}
              accessibilityLabel={t('conn.name')}
            />
          </Field>
          <Field label={t('conn.url')} {...(shown && errors.url ? { error: errors.url } : {})}>
            <Input
              value={form.value.url}
              onChangeText={(url) => set({ url })}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              placeholder="https://"
              invalid={shown && !!errors.url}
              accessibilityLabel={t('conn.url')}
            />
          </Field>
          <Field
            label={t('conn.headerName')}
            hint={t(form.editing?.hasHeader ? 'conn.headerKept' : 'conn.headerHint')}
            {...(shown && errors.header ? { error: errors.header } : {})}
          >
            <Input
              value={form.value.headerName}
              onChangeText={(headerName) => set({ headerName })}
              autoCapitalize="none"
              autoCorrect={false}
              invalid={shown && !!errors.header}
              accessibilityLabel={t('conn.headerName')}
            />
          </Field>
          <Field label={t('conn.headerValue')}>
            <Input
              value={form.value.headerValue}
              onChangeText={(headerValue) => set({ headerValue })}
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry
              accessibilityLabel={t('conn.headerValue')}
            />
          </Field>
          {form.editing?.hasHeader && (
            <Choice
              multiple
              label={t('conn.dropHeader')}
              picked={form.value.dropHeader}
              onPress={() => set({ dropHeader: !form.value.dropHeader })}
            />
          )}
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
