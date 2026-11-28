/** @jsxRuntime automatic */
import { useState, type ReactNode } from 'react'
import { View } from 'react-native'
import { Badge } from '../../Badge.tsx'
import { Button } from '../../Button.tsx'
import { Choice } from '../../Choice.tsx'
import { Callout, EmptyState } from '../../Feedback.tsx'
import type { Install, InstallStatus } from '../../model.ts'
import { Row, RowGroup } from '../../Row.tsx'
import { Sheet } from '../../Sheet.tsx'
import '../../strings/plugins.ts'
import { Text } from '../../Text.tsx'
import { useT, useTheme } from '../../theme.tsx'
import { ListSkeleton } from '../cabinet/parts.tsx'
import { Gutter, isLive, MachineShell } from './shell.tsx'

/** A chat plugin of the machine: what draws a code block of an answer as a visual. */
export interface PluginRow {
  id: string
  name: string
  description: string
  blocks: string[]
  /**
   * Built into Buff Code, the person's own for every project, for this project only, or a draft
   * the agent is still making (#991).
   */
  origin: 'builtin' | 'user' | 'local' | 'draft'
  enabled: boolean
  /** Why it cannot work, in words. */
  problem?: string
  /** It has an example to show. */
  example: boolean
}

const GROUPS: readonly PluginRow['origin'][] = ['draft', 'local', 'user', 'builtin']

/**
 * Chat plugins of a machine (#595, #986, #991): drafts, the person's own and built in, each with
 * what it is for, a switch and an example drawn as in a chat. New ones are made — and one's own
 * changed («Change with AI») — by the agent in Self-setup; here they are looked over and switched.
 */
export function PluginsScreen({
  install,
  status,
  plugins,
  loading = false,
  failed = false,
  onToggle,
  onChange,
  onRetry,
  onMenu,
  example,
}: {
  install: Install
  status: InstallStatus
  plugins: PluginRow[]
  loading?: boolean
  /** The list could not be read — an older machine has no chat plugins. */
  failed?: boolean
  onToggle?: (id: string, enabled: boolean) => void
  /** Open a self-setup chat that asks to change the person's own plugin. */
  onChange?: (plugin: PluginRow) => void
  onRetry?: () => void
  onMenu?: () => void
  /** The plugin's example drawn in its frame — the app's, since the web view is the app's. */
  example?: (plugin: PluginRow) => ReactNode
}) {
  const t = useT()
  const theme = useTheme()
  const live = isLive(status)
  const [openId, setOpenId] = useState<string | null>(null)
  const open = plugins.find((plugin) => plugin.id === openId) ?? null
  const groups = GROUPS.flatMap((origin) => {
    const own = plugins.filter((plugin) => plugin.origin === origin)
    return own.length ? [{ origin, plugins: own }] : []
  })
  return (
    <>
      <MachineShell install={install} status={status} title={t('plugins.title')} onMenu={onMenu}>
        <View style={{ gap: theme.space(4), paddingVertical: theme.space(4) }}>
          <Gutter>
            <Text tone="fg2">{t('plugins.lead')}</Text>
          </Gutter>
          {loading ? (
            <Gutter>
              <ListSkeleton rows={2} />
            </Gutter>
          ) : failed ? (
            <EmptyState
              icon="sparkles"
              title={t('plugins.failed')}
              text={t('plugins.failedText')}
              action={onRetry ? { label: t('common.retry'), onPress: onRetry } : undefined}
            />
          ) : plugins.length === 0 ? (
            <EmptyState icon="sparkles" title={t('plugins.empty')} />
          ) : (
            groups.map((group) => (
              <Gutter key={group.origin} gap={theme.space(2)}>
                <Text variant="label" tone="muted">
                  {t(`plugins.${group.origin}`)}
                </Text>
                <RowGroup>
                  {group.plugins.map((plugin) => (
                    <Row
                      key={plugin.id}
                      icon="sparkles"
                      title={plugin.name}
                      subtitle={plugin.problem ?? plugin.description}
                      lines={2}
                      trailing={
                        <Badge tone={plugin.problem ? 'crit' : plugin.enabled ? 'ok' : 'neutral'}>
                          {t(
                            plugin.problem
                              ? 'plugins.broken'
                              : plugin.enabled
                                ? 'plugins.on'
                                : 'plugins.offBadge',
                          )}
                        </Badge>
                      }
                      chevron
                      onPress={() => setOpenId(plugin.id)}
                    />
                  ))}
                </RowGroup>
              </Gutter>
            ))
          )}
        </View>
      </MachineShell>
      {open && (
        <Sheet title={open.name} onClose={() => setOpenId(null)}>
          <View style={{ gap: theme.space(4) }}>
            <Text tone="fg2">{open.description}</Text>
            <Text variant="caption" tone="muted">
              {t('plugins.draws', { blocks: open.blocks.join(', ') })}
            </Text>
            {open.problem ? (
              <Callout tone="crit">{open.problem}</Callout>
            ) : (
              <Choice
                multiple
                label={t('plugins.enabled')}
                hint={t('plugins.enabledHint')}
                picked={open.enabled}
                disabled={!live}
                onPress={() => onToggle?.(open.id, !open.enabled)}
              />
            )}
            {onChange && open.origin !== 'builtin' && (
              <Button
                leadingIcon="sparkles"
                disabled={!live}
                onPress={() => {
                  setOpenId(null)
                  onChange(open)
                }}
              >
                {t('plugins.change')}
              </Button>
            )}
            {open.example && !open.problem && example && (
              <View style={{ gap: theme.space(2) }}>
                <Text variant="label" tone="muted">
                  {t('plugins.example')}
                </Text>
                {example(open)}
              </View>
            )}
          </View>
        </Sheet>
      )}
    </>
  )
}
