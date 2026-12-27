/** @jsxRuntime automatic */
import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import { Chip } from '../../Chip.tsx'
import { Segmented } from '../../Field.tsx'
import type { Attachment, Install, InstallStatus } from '../../model.ts'
import type { StarterOffer } from '../../../shared/chat-model.ts'
import { Text } from '../../Text.tsx'
import { useT, useTheme } from '../../theme.tsx'
import { Greeting, Starters } from '../start-hello.tsx'
import type { PermissionMode } from './model.ts'
import { isLive, MachineShell } from './shell.tsx'
import { ChatComposer, type ChatChoice } from './chat-composer.tsx'

export const MODE_KEY: Record<PermissionMode, string> = {
  ask: 'buffcode.modeAsk',
  edit: 'buffcode.modeEdit',
  full: 'buffcode.modeFull',
  custom: 'buffcode.modeCustom',
}
export const MODE_HINT: Record<PermissionMode, string> = {
  ask: 'buffcode.modeAskHint',
  edit: 'buffcode.modeEditHint',
  full: 'buffcode.modeFullHint',
  custom: 'buffcode.modeCustom',
}

/** The permission mode and the «Plan» mark, as a form's control (the chat's details). */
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
 * A new chat on a machine (#1074): an empty chat, as on the web and the start screen — the
 * greeting and the starters, then the one chat composer with the chat's `choice`. The page adds
 * its own rules: a computer's chat needs a project (a send without one marks it); a new setup
 * (#891) has no project to choose — the agent works in the machine's last one, named in
 * `choice.project`; neither a plan nor a setup takes the person's own agent; a cloud machine's
 * permissions and window are its own.
 */
export function NewSessionScreen({
  install,
  status,
  choice,
  prompt = '',
  setup: setupOnly = false,
  offers = [],
  starting = false,
  onMenu,
  onBack,
  onPrompt,
  onPromptSelection,
  staged = [],
  onAttach,
  onRemoveStaged,
  onOpenStaged,
  onStart,
  onRepair,
}: {
  install: Install
  status: InstallStatus
  /** What the chat runs with, as the host knows it; the page applies its rules over it. */
  choice: ChatChoice
  prompt?: string
  /** Setup mode (#765, #891): a session where the agent connects itself to what the user needs. */
  setup?: boolean
  /** The host's starter offers (#993); none — the built-in starters; null — not known yet. */
  offers?: StarterOffer[] | null
  /** The chat is being started: the send waits. */
  starting?: boolean
  onMenu?: () => void
  onBack?: () => void
  onPrompt?: (text: string) => void
  /** Where the caret stands in the box (#1146): the next attachment's mark goes there. */
  onPromptSelection?: (at: number) => void
  /** Files for the first message (#943); no handler — the page attaches nothing. */
  staged?: Attachment[]
  onAttach?: () => void
  onRemoveStaged?: (id: string) => void
  /** A file for the first message opened by its chip or its mark (#1201): the host shows it. */
  onOpenStaged?: (id: string) => void
  onStart?: () => void
  onRepair?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  const live = isLive(status)
  const setup = setupOnly || choice.work === 'setup'
  // A computer's chat runs in a project; a cloud machine's may go without one (PR-02).
  const needsProject = !install.cloud && !setup
  const hasProject = !!choice.project?.name
  const [missing, setMissing] = useState(false)
  const [focus, setFocus] = useState(0)
  const send = () => {
    if (needsProject && !hasProject) return setMissing(true)
    // A cloud machine that has not named its models yet takes the message all the same (#1292).
    if (choice.model?.id || install.cloud) onStart?.()
  }
  const { project, agents, onPickAgent, mode, onMode, context, onPickContext, ...rest } = choice
  const shown: ChatChoice = {
    ...rest,
    // #1292: a cloud machine that has not named its models yet has no chip — it is not the person's
    // to choose.
    ...(choice.model || !install.cloud ? { model: choice.model ?? {} } : {}),
    ...(setup || !project ? {} : { project: { ...project, missing, disabled: !live } }),
    ...(!setup && choice.work !== 'plan' && onPickAgent
      ? { onPickAgent, ...(agents ? { agents } : {}) }
      : {}),
    // #964: a cloud machine's permission rules and window are its own — nothing to choose.
    ...(install.cloud
      ? {}
      : {
          ...(mode ? { mode } : {}),
          ...(onMode ? { onMode } : {}),
          ...(context ? { context } : {}),
          ...(onPickContext ? { onPickContext } : {}),
        }),
  }
  return (
    <MachineShell
      install={install}
      status={status}
      title={t(setup ? 'buffcode.newSetup' : 'buffcode.newSession')}
      writes
      onMenu={onMenu}
      onBack={onBack}
      onRepair={onRepair}
      scroll={false}
    >
      {/* An empty chat (#1074): the greeting over the box, the box at the bottom — no form. */}
      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          gap: theme.space(5),
          paddingVertical: theme.space(6),
        }}
      >
        <Greeting />
        {!setup && (
          <Starters
            offers={offers}
            onIdea={(_, words) => (onPrompt?.(words), setFocus((n) => n + 1))}
          />
        )}
      </ScrollView>
      {setup && !hasProject && (
        <Text
          variant="caption"
          tone="muted"
          style={{ paddingHorizontal: theme.space(4), paddingTop: theme.space(2) }}
        >
          {t('buffcode.setupNoProject')}
        </Text>
      )}
      <ChatComposer
        opened
        value={prompt}
        disabled={!live}
        sending={starting}
        attachments={staged}
        focusKey={focus}
        placeholder={t(setup ? 'buffcode.setupPrompt' : 'buffcode.promptPlaceholder')}
        onChange={onPrompt}
        {...(onPromptSelection ? { onSelection: onPromptSelection } : {})}
        onSend={send}
        {...(onAttach ? { onAttach } : {})}
        {...(onRemoveStaged ? { onRemoveAttachment: onRemoveStaged } : {})}
        {...(onOpenStaged ? { onOpenAttachment: onOpenStaged } : {})}
        choice={shown}
      />
    </MachineShell>
  )
}
