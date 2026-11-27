/** @jsxRuntime automatic */
import { View } from 'react-native'
import { Button } from '../../Button.tsx'
import { Chip } from '../../Chip.tsx'
import { Field, Input, Segmented, SelectField } from '../../Field.tsx'
import type { Attachment, Install, InstallStatus } from '../../model.ts'
import { RowGroup } from '../../Row.tsx'
import { sendOnEnter } from '../../send-key.ts'
import { Text } from '../../Text.tsx'
import { useLocale, useT, useTheme } from '../../theme.tsx'
import type { BcAgent, BcModel, BcProject, PermissionMode } from './model.ts'
import { Gutter, isLive, MachineShell } from './shell.tsx'
import { variantHint, variantLabel } from './variant.ts'
import { contextLabel } from './context.ts'
import { AttachmentRow } from '../cabinet/attachments.tsx'
import { WorkModeControl, type WorkMode } from './work-mode.tsx'

export const MODE_KEY: Record<PermissionMode, string> = {
  ask: 'buffcode.modeAsk',
  edit: 'buffcode.modeEdit',
  full: 'buffcode.modeFull',
  custom: 'buffcode.modeCustom',
}
const MODE_HINT: Record<PermissionMode, string> = {
  ask: 'buffcode.modeAskHint',
  edit: 'buffcode.modeEditHint',
  full: 'buffcode.modeFullHint',
  custom: 'buffcode.modeCustom',
}

/** The permission mode and the «Plan» mark, as the composer's control. */
export function PermissionModeControl({
  mode,
  plan = false,
  hasPlan = true,
  disabled = false,
  onMode,
  onPlan,
}: {
  mode: PermissionMode
  plan?: boolean
  hasPlan?: boolean
  disabled?: boolean
  onMode?: (mode: PermissionMode) => void
  onPlan?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  const options = (['ask', 'edit', 'full'] as const).map((id) => ({ id, label: t(MODE_KEY[id]) }))
  return (
    <View
      style={{ gap: theme.space(2), opacity: disabled ? 0.5 : 1 }}
      pointerEvents={disabled ? 'none' : 'auto'}
    >
      <Segmented
        options={
          mode === 'custom' ? [{ id: 'custom', label: t(MODE_KEY.custom) }, ...options] : options
        }
        value={mode}
        onChange={(id) => onMode?.(id as PermissionMode)}
      />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space(2) }}>
        <Text variant="caption" tone="muted" style={{ flex: 1 }}>
          {plan ? t('buffcode.planHint') : t(MODE_HINT[mode])}
        </Text>
        {hasPlan && (
          <Chip selected={plan} icon="listChecks" onPress={onPlan}>
            {t('buffcode.plan')}
          </Chip>
        )}
      </View>
    </View>
  )
}

/**
 * A new session: a project and a model from the service's lists, both mandatory; the agent too,
 * except under «Plan», which is the plan agent. A new setup (#891) is the same page without the
 * project, the agent and «Plan»: the agent is Setup, the project is the machine's last one.
 */
export function NewSessionScreen({
  install,
  status,
  project,
  model,
  agent,
  mode = 'ask',
  plan = false,
  prompt = '',
  setup: setupOnly = false,
  work,
  onWork,
  onBack,
  onPickProject,
  onPickModel,
  onPickAgent,
  variant,
  onPickVariant,
  context,
  modelWindow,
  onPickContext,
  onMode,
  onPlan,
  onPrompt,
  staged = [],
  onAttach,
  onRemoveStaged,
  onStart,
  onRepair,
}: {
  install: Install
  status: InstallStatus
  project?: BcProject
  model?: BcModel
  agent?: BcAgent
  mode?: PermissionMode
  plan?: boolean
  prompt?: string
  /** Setup mode (#765, #891): a session where the agent connects itself to what the user needs. */
  setup?: boolean
  /**
   * The work mode (#894): Work, Plan, Setup as one switch in place of the «Plan» chip; Setup turns
   * the page into a new setup.
   */
  work?: WorkMode
  onWork?: (next: WorkMode) => void
  onBack?: () => void
  onPickProject?: () => void
  onPickModel?: () => void
  onPickAgent?: () => void
  /** The model's thinking mode (#759): its variant id; no handler — the model has none. */
  variant?: string
  onPickVariant?: () => void
  /** The session's context window (#839): the cap in tokens, 0 — the model's window; no handler — not picked here. */
  context?: number
  modelWindow?: number
  onPickContext?: () => void
  onMode?: (mode: PermissionMode) => void
  onPlan?: () => void
  onPrompt?: (text: string) => void
  /** Files for the first message (#943); no handler — the page attaches nothing. */
  staged?: Attachment[]
  onAttach?: () => void
  onRemoveStaged?: (id: string) => void
  onStart?: () => void
  onRepair?: () => void
}) {
  const t = useT()
  const locale = useLocale()
  const theme = useTheme()
  const live = isLive(status)
  const ready = live && !!project && !!model
  const setup = setupOnly || work === 'setup'
  const planned = work ? work === 'plan' : plan
  return (
    <MachineShell
      install={install}
      status={status}
      title={t(setup ? 'buffcode.newSetup' : 'buffcode.newSession')}
      onBack={onBack}
      onRepair={onRepair}
      footer={
        <View style={{ padding: theme.space(4), gap: theme.space(2) }}>
          {/* #971: the paperclip stays in sight beside «Start», as in a chat's composer — below the
              form it hid under the keyboard and past the fold. */}
          <View style={{ flexDirection: 'row', gap: theme.space(2) }}>
            {onAttach && (
              <Button variant="outline" leadingIcon="paperclip" onPress={onAttach} disabled={!live}>
                {staged.length ? `${t('cabinet.attach')} · ${staged.length}` : t('cabinet.attach')}
              </Button>
            )}
            <View style={{ flex: 1 }}>
              <Button
                variant="primary"
                block
                leadingIcon="play"
                disabled={!ready}
                onPress={onStart}
              >
                {t('buffcode.start')}
              </Button>
            </View>
          </View>
          {/* #964: a cloud machine has no computer for the session to open on. */}
          {(!install.cloud || (setup && !project)) && (
            <Text variant="caption" tone="muted" align="center">
              {t(setup && !project ? 'buffcode.setupNoProject' : 'buffcode.startHint')}
            </Text>
          )}
        </View>
      }
    >
      <View style={{ paddingTop: theme.space(4) }}>
        <Gutter gap={theme.space(4)}>
          {/* The text comes first, as in the leaders' apps and the web client (FL-10): what the
              chat runs with is below it, already chosen. */}
          <Input
            rows={4}
            autoFocus={live}
            placeholder={t(setup ? 'buffcode.setupPrompt' : 'buffcode.promptPlaceholder')}
            value={prompt}
            onChangeText={onPrompt}
            editable={live}
            // A browser with a keyboard (#964): Enter starts the session with what is typed.
            {...sendOnEnter(onStart, ready && !!prompt?.trim())}
          />
          {staged.length > 0 && (
            <RowGroup title={t('cabinet.attachments')}>
              {staged.map((a) => (
                <AttachmentRow
                  key={a.id}
                  attachment={a}
                  onRemove={() => onRemoveStaged?.(a.id)}
                  disabled={!live}
                />
              ))}
            </RowGroup>
          )}
          {onWork && work && (
            <Field label={t('buffcode.workMode')}>
              <WorkModeControl work={work} disabled={!live} onWork={onWork} />
            </Field>
          )}
          {setup ? (
            onWork ? null : (
              <Text tone="muted">{t('buffcode.setupHint')}</Text>
            )
          ) : (
            <Field label={t('buffcode.project')} required={!install.cloud}>
              <SelectField
                icon="folderGit"
                value={project?.name}
                placeholder={t('buffcode.chooseProject')}
                onPress={onPickProject}
                disabled={!live}
              />
            </Field>
          )}
          <Field label={t('buffcode.model')} required>
            <SelectField
              icon="cpu"
              value={model ? [model.name, model.provider].filter(Boolean).join(' · ') : undefined}
              placeholder={t('buffcode.chooseModel')}
              onPress={onPickModel}
              disabled={!live}
            />
          </Field>
          {onPickVariant && (
            <Field label={t('buffcode.thinkingMode')} hint={variantHint(t, variant ?? 'default')}>
              <SelectField
                icon="brain"
                placeholder={t('buffcode.thinkingMode')}
                value={variantLabel(t, variant ?? 'default')}
                onPress={onPickVariant}
                disabled={!live}
              />
            </Field>
          )}
          {/* A cloud machine's window is its own: a number with nothing to decide by. */}
          {onPickContext && !install.cloud && (
            <Field label={t('buffcode.contextWindow')} hint={t('buffcode.contextHint')}>
              <SelectField
                icon="layers"
                placeholder={t('buffcode.contextWindow')}
                value={contextLabel(locale, context ?? 0, modelWindow)}
                onPress={onPickContext}
                disabled={!live}
              />
            </Field>
          )}
          {/* The engine's own agents are the work mode above: the field is for a choice among the
              person's own agents, and without one to make there is no field (TX-02). */}
          {!setup && onPickAgent && (
            <Field label={t('buffcode.agent')}>
              <SelectField
                icon="bot"
                value={planned ? 'plan' : agent?.name}
                placeholder="build"
                onPress={onPickAgent}
                disabled={!live || planned}
              />
            </Field>
          )}
          {/* #964: a cloud machine's permission rules are its own — nothing to choose. */}
          {!install.cloud && (
            <Field label={t('buffcode.permissionMode')}>
              <PermissionModeControl
                mode={mode}
                plan={!setup && planned}
                hasPlan={!setup && !onWork}
                disabled={!live}
                onMode={onMode}
                onPlan={onPlan}
              />
            </Field>
          )}
        </Gutter>
      </View>
    </MachineShell>
  )
}
