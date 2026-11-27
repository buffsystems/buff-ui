/** @jsxRuntime automatic */
import { View } from 'react-native'
import { Badge } from '../../Badge.tsx'
import { Button } from '../../Button.tsx'
import { Card, KeyValue } from '../../Card.tsx'
import { Choice } from '../../Choice.tsx'
import { Field, SelectField } from '../../Field.tsx'
import { Sheet } from '../../Sheet.tsx'
import '../../strings/connections.ts'
import { Text } from '../../Text.tsx'
import { useLocale, useT, useTheme } from '../../theme.tsx'
import type { SessionDetails } from './model.ts'
import { variantHint, variantLabel } from './variant.ts'
import { contextLabel } from './context.ts'
import { Eyebrow, originLabel } from './shell.tsx'
import { WorkModeControl, type WorkMode } from './work-mode.tsx'

/** «Session details»: where it runs, its branch, the MCP servers and the LSPs, a way to review. */

export function SessionDetailsSheet({
  details,
  disabled = false,
  onReview,
  model,
  mode,
  variant,
  onModel,
  onMode,
  onConnection,
  onVariant,
  context,
  modelWindow,
  onContext,
  work,
  hasPlan,
  hasSetup,
  onWork,
  onClose,
}: {
  details: SessionDetails
  disabled?: boolean
  onReview?: () => void
  /** The session's model and permission mode, changed from here (#653). */
  model?: string
  mode?: string
  onModel?: () => void
  onMode?: () => void
  /** A connection is turned off for this chat alone, or back on (R13-07). */
  onConnection?: (name: string, on: boolean) => void
  /** The model's thinking mode (#759) by its variant id; no handler — the model has none. */
  variant?: string
  onVariant?: () => void
  /** The session's context window (#839): the cap in tokens, 0 — the model's window. */
  context?: number
  modelWindow?: number
  onContext?: () => void
  /**
   * The work mode (#894): Work, Plan, Setup as one switch, on top of the session's settings. Setup
   * (#765) used to be a lone toggle below them.
   */
  work?: WorkMode
  hasPlan?: boolean
  hasSetup?: boolean
  onWork?: (next: WorkMode) => void
  onClose?: () => void
}) {
  const t = useT()
  const locale = useLocale()
  const theme = useTheme()
  return (
    <Sheet
      title={t('buffcode.sessionDetails')}
      onClose={onClose}
      // A chat with no changes' view (a cloud one) has nowhere to go from here.
      {...(onReview
        ? {
            footer: (
              <Button block leadingIcon="gitPullRequest" disabled={disabled} onPress={onReview}>
                {t('buffcode.detailsReview')}
              </Button>
            ),
          }
        : {})}
    >
      {(onModel || onMode || onVariant || onContext || onWork) && (
        <Card style={{ gap: theme.space(2) }}>
          {onWork && work && (
            <Field label={t('buffcode.workMode')}>
              <WorkModeControl
                work={work}
                {...(hasPlan === undefined ? {} : { plan: hasPlan })}
                {...(hasSetup === undefined ? {} : { setup: hasSetup })}
                disabled={disabled}
                onWork={onWork}
              />
            </Field>
          )}
          {onModel && (
            <Field label={t('buffcode.model')}>
              <SelectField
                value={model}
                placeholder={t('buffcode.chooseModel')}
                icon="sparkles"
                onPress={onModel}
                disabled={disabled}
              />
            </Field>
          )}
          {onVariant && (
            <Field label={t('buffcode.thinkingMode')} hint={variantHint(t, variant ?? 'default')}>
              <SelectField
                value={variantLabel(t, variant ?? 'default')}
                icon="brain"
                placeholder={t('buffcode.thinkingMode')}
                onPress={onVariant}
                disabled={disabled}
              />
            </Field>
          )}
          {onContext && (
            <Field label={t('buffcode.contextWindow')} hint={t('buffcode.contextHint')}>
              <SelectField
                value={contextLabel(locale, context ?? 0, modelWindow)}
                icon="layers"
                placeholder={t('buffcode.contextWindow')}
                onPress={onContext}
                disabled={disabled}
              />
            </Field>
          )}
          {onMode && (
            <Field label={t('buffcode.permissionMode')}>
              <SelectField
                value={mode}
                placeholder={t('buffcode.permissionMode')}
                icon="shieldCheck"
                onPress={onMode}
                disabled={disabled}
              />
            </Field>
          )}
        </Card>
      )}
      <Eyebrow>{t('buffcode.detailsMcp')}</Eyebrow>
      <Card>
        {details.mcp.length === 0 ? (
          <Text variant="label" tone="muted">
            {t('buffcode.detailsMcpEmpty')}
          </Text>
        ) : (
          details.mcp.map((server) =>
            // An engine that switches a connection per chat names its state (`on`): the row is
            // then a tick — off here, the connection's tools leave this chat alone (R13-07).
            server.on !== undefined && onConnection ? (
              <Choice
                key={server.name}
                multiple
                label={server.name}
                hint={
                  server.on
                    ? t(server.ok ? 'buffcode.detailsConnected' : 'buffcode.detailsFailed')
                    : t('conn.offHere')
                }
                picked={server.on}
                disabled={disabled}
                onPress={() => onConnection(server.name, !server.on)}
              />
            ) : (
              <View
                key={server.name}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: theme.space(2),
                  paddingVertical: 4,
                }}
              >
                <Text variant="label" style={{ flex: 1 }}>
                  {server.name}
                </Text>
                <Badge tone={server.ok ? 'ok' : 'crit'}>
                  {t(server.ok ? 'buffcode.detailsConnected' : 'buffcode.detailsFailed')}
                </Badge>
              </View>
            ),
          )
        )}
      </Card>
      {details.lsp.length > 0 && (
        <>
          <Eyebrow>{t('buffcode.detailsLsp')}</Eyebrow>
          <Card>
            <Text variant="label">{details.lsp.join(' · ')}</Text>
          </Card>
        </>
      )}
      {/* What the chat is, after what can be changed in it (CO-03); a fact that says nothing —
          no folder told, no branch — is left out. */}
      <Eyebrow>{t('buffcode.detailsFacts')}</Eyebrow>
      <Card>
        {details.directory !== '' && (
          <KeyValue label={t('buffcode.detailsDirectory')} value={details.directory} mono />
        )}
        {details.branch && (
          <KeyValue label={t('buffcode.detailsBranch')} value={details.branch} mono />
        )}
        {details.baseBranch && (
          <KeyValue label="" value={t('buffcode.detailsBase', { branch: details.baseBranch })} />
        )}
        <KeyValue
          label={t('buffcode.detailsOrigin')}
          value={originLabel(t, details.origin, true)}
        />
        <KeyValue label={t('buffcode.detailsCreated')} value={details.created} />
      </Card>
    </Sheet>
  )
}
