/*
  The one composer of every chat (#1074): the phone, the web client and the desktop window send
  through the same box. What it shows and with what words is decided here, once — where the
  message goes and the project over the box; in its row the model's chip (its sheet: the models,
  the thinking, the context window, the agent, the chat's details), the work mode and the
  permissions. Pure and platform-free: each face draws `composerView` with its own components.
*/
import { aiContextLabel, aiContextPickerItems, aiThinkingWords } from './ai-modes.ts'
import type { PermissionMode } from './chat-model.ts'
import type { Locale } from './locale.ts'

/** What the agent is doing (#894): working on the task, drafting a plan, or setting itself up. */
export type WorkMode = 'work' | 'plan' | 'setup'

/** A model the chat may answer with: its name and what it is for. */
export interface ModelChoice {
  id: string
  name: string
  hint?: string
}

/** Where the message goes (the start screen): Buff, a computer, or a computer still to connect. */
export interface ChatTarget {
  kind: 'buff' | 'computer' | 'connect'
  name?: string
  /** A computer that is not on the link now. */
  offline?: boolean
  onPress?: () => void
}

/** The project over the box; `name` absent — not chosen yet. */
export interface ChatProject {
  name?: string
  /** A computer's chat needs one and a send was tried without it. */
  missing?: boolean
  disabled?: boolean
  onPress?: () => void
}

/**
 * What a chat runs with, as data. Every part is optional: what is absent is not shown — a cloud
 * machine has no permissions, an open chat no project to pick, a model with no modes no thinking.
 * A handler absent — its row is not offered.
 */
export interface ChatChoice {
  target?: ChatTarget
  project?: ChatProject
  /** The model in force: its id (marked in the sheet) and its name (on the chip). */
  model?: { id?: string; name?: string }
  /** Not to be picked now: the list has not come. */
  modelDisabled?: boolean
  /** The sheet's models; absent — the chip hands its press to `onModel`. */
  models?: ModelChoice[]
  onPickModel?: (id: string) => void
  onModel?: () => void
  /** The thinking's variant id (#759); the default one is not named on the chip. */
  variant?: string
  /** The model's thinking modes; none — the model has none: no thinking to pick. */
  variants?: string[]
  onPickVariant?: (id: string) => void
  /** The context window (#839): the cap in tokens (0 — the model's own) and the model's window. */
  context?: { tokens: number; window?: number }
  /** A size picked: its tokens as a string, or `custom` — the face's host asks for a number. */
  onPickContext?: (id: string) => void
  /** The person's own agents (TX-02) and the one in force, by id. */
  agents?: { id: string; name: string }[]
  agent?: string
  onPickAgent?: (id: string) => void
  /** «О чате»: an open chat's details. */
  onDetails?: () => void
  /** «Управление моделями»: where the machine's models are connected and hidden (the window's). */
  onManageModels?: () => void
  work?: WorkMode
  /** The modes this machine offers; one alone is no choice — no icon. */
  works?: WorkMode[]
  /** Not known yet (the chat's state has not come): the mode is shown and takes no press. */
  workDisabled?: boolean
  onWork?: (work: WorkMode) => void
  mode?: PermissionMode
  onMode?: (mode: PermissionMode) => void
}

export type SheetRowId = 'thinking' | 'context' | 'agent' | 'details' | 'manage'

/** One option of a mode's menu: its id, its name, what it means. */
export interface ModeOption<Id extends string> {
  id: Id
  title: string
  hint?: string
}

/** A mode shown as an icon with a menu: what the setting is, the value, the options. */
export interface ModeView<Id extends string> {
  label: string
  value: Id
  options: ModeOption<Id>[]
  /** Shown, not pressed: the value is not known yet. */
  disabled?: boolean
}

/**
 * A row of the model's sheet: the setting, its value, and — for a choice — its options with the
 * one in force; the details row is an action, no options.
 */
export interface SheetRow {
  id: SheetRowId
  title: string
  value?: string
  options?: ModeOption<string>[]
  current?: string
}

/** The composer as a face draws it: the words, the states, the order. */
export interface ComposerView {
  target?: { kind: ChatTarget['kind']; label: string; spoken: string }
  project?: { label: string; spoken: string; error: boolean; disabled: boolean }
  /** The line under a marked project chip. */
  projectNeeded?: string
  /** `sheet` — the press opens the sheet; else it is handed to `onModel`. */
  model?: { label: string; spoken: string; disabled: boolean; sheet: boolean }
  sheet: {
    title: string
    models: ModelChoice[]
    current?: string
    rows: SheetRow[]
  }
  work?: ModeView<WorkMode>
  mode?: ModeView<PermissionMode>
}

const RU = {
  to: 'Кому: {name}',
  connect: 'Подключить компьютер',
  offline: '{name} · не в сети',
  project: 'Проект',
  chooseProject: 'Выберите проект',
  projectNeeded: 'Нужен проект: в нём будет работать агент',
  model: 'Модель',
  chooseModel: 'Выберите модель',
  modelAndThinking: 'Модель и размышления',
  thinking: 'Режим размышлений',
  context: 'Окно контекста',
  agent: 'Агент',
  details: 'О чате',
  manage: 'Управление моделями',
  workMode: 'Режим работы',
  work: 'Работа',
  workHint: 'Агент выполняет задачу: читает, правит и запускает',
  plan: 'План',
  planHint: 'Агент только читает и пишет план',
  setup: 'Самонастройка',
  setupHint: 'Агент сам подключает себя к сервисам, аккаунтам и папкам',
  permissionMode: 'Режим разрешений',
  ask: 'Спрашивать',
  askHint: 'Вопрос перед каждой правкой и командой',
  edit: 'Править самому',
  editHint: 'Правит файлы сам; команды — с вопросом',
  full: 'Полный доступ',
  fullHint: 'Правки и команды в проекте без вопросов',
  custom: 'Свои правила',
}
type Words = Record<keyof typeof RU, string>

const WORDS: Record<Locale, Words> = {
  ru: RU,
  en: {
    to: 'To: {name}',
    connect: 'Connect a computer',
    offline: '{name} · offline',
    project: 'Project',
    chooseProject: 'Choose a project',
    projectNeeded: 'A project is needed: the agent works in it',
    model: 'Model',
    chooseModel: 'Choose a model',
    modelAndThinking: 'Model and thinking',
    thinking: 'Thinking mode',
    context: 'Context window',
    agent: 'Agent',
    details: 'About the chat',
    manage: 'Manage models',
    workMode: 'Work mode',
    work: 'Work',
    workHint: 'The agent does the task: reads, edits and runs',
    plan: 'Plan',
    planHint: 'The agent only reads and drafts a plan',
    setup: 'Self-setup',
    setupHint: 'The agent connects itself to services, accounts and folders',
    permissionMode: 'Permission mode',
    ask: 'Ask',
    askHint: 'A question before every edit and command',
    edit: 'Edit on its own',
    editHint: 'Edits files on its own; commands get a question',
    full: 'Full access',
    fullHint: 'Edits and commands in the project — no questions',
    custom: 'Custom rules',
  },
}

const WORKS: readonly WorkMode[] = ['work', 'plan', 'setup']
const MODES = ['ask', 'edit', 'full'] as const

function targetView(t: ChatTarget, w: Words): ComposerView['target'] {
  const name = t.name ?? ''
  const label =
    t.kind === 'connect' ? w.connect : t.offline ? w.offline.replace('{name}', name) : name
  return {
    kind: t.kind,
    label,
    spoken: t.kind === 'connect' ? label : w.to.replace('{name}', label),
  }
}

function workView(c: ChatChoice, w: Words): ComposerView['work'] {
  const work = c.work
  if (!work) return undefined
  const offered = WORKS.filter((id) => id === work || (c.works ?? []).includes(id))
  if (offered.length < 2) return undefined
  return {
    label: w.workMode,
    value: work,
    ...(c.workDisabled ? { disabled: true } : {}),
    options: offered.map((id) => ({ id, title: w[id], hint: w[`${id}Hint`] })),
  }
}

function modeView(mode: PermissionMode | undefined, w: Words): ComposerView['mode'] {
  if (!mode) return undefined
  const options: ModeOption<PermissionMode>[] = MODES.map((id) => ({
    id,
    title: w[id],
    hint: w[`${id}Hint`],
  }))
  return {
    label: w.permissionMode,
    value: mode,
    // Custom rules are offered only where they are in force: they are made elsewhere.
    options: mode === 'custom' ? [{ id: 'custom', title: w.custom }, ...options] : options,
  }
}

function thinkingRow(c: ChatChoice, locale: Locale, w: Words): SheetRow[] {
  if (!c.onPickVariant || !c.variants?.length) return []
  const current = c.variant ?? 'default'
  const ids = ['default', ...c.variants.filter((id) => id !== 'default')]
  return [
    {
      id: 'thinking',
      title: w.thinking,
      value: aiThinkingWords(current, locale).label,
      current,
      options: ids.map((id) => {
        const words = aiThinkingWords(id, locale)
        return { id, title: words.label, ...(words.hint ? { hint: words.hint } : {}) }
      }),
    },
  ]
}

function contextRow(c: ChatChoice, locale: Locale, w: Words): SheetRow[] {
  if (!c.onPickContext || !c.context) return []
  const { tokens, window } = c.context
  return [
    {
      id: 'context',
      title: w.context,
      value: aiContextLabel(tokens, locale, window),
      current: String(tokens),
      options: aiContextPickerItems(locale, window, tokens).map((o) => ({
        id: o.id,
        title: o.title,
        ...(o.subtitle ? { hint: o.subtitle } : {}),
      })),
    },
  ]
}

function agentRow(c: ChatChoice, w: Words): SheetRow[] {
  if (!c.onPickAgent || !c.agents?.length) return []
  const name = c.agents.find((a) => a.id === c.agent)?.name
  return [
    {
      id: 'agent',
      title: w.agent,
      ...(name ? { value: name } : {}),
      ...(c.agent ? { current: c.agent } : {}),
      options: c.agents.map((a) => ({ id: a.id, title: a.name })),
    },
  ]
}

function sheetRows(c: ChatChoice, locale: Locale, w: Words): SheetRow[] {
  return [
    ...thinkingRow(c, locale, w),
    ...contextRow(c, locale, w),
    ...agentRow(c, w),
    ...(c.onDetails ? [{ id: 'details' as const, title: w.details }] : []),
    ...(c.onManageModels ? [{ id: 'manage' as const, title: w.manage }] : []),
  ]
}

/** What the composer shows for `choice`; `disabled` — offline: nothing can be picked. */
export function composerView(
  c: ChatChoice,
  locale: Locale,
  o: { disabled?: boolean } = {},
): ComposerView {
  const w = WORDS[locale]
  const error = !!c.project?.missing && !c.project.name
  const named =
    c.variant && c.variant !== 'default' ? aiThinkingWords(c.variant, locale).label : undefined
  const modelLabel = [c.model?.name ?? w.chooseModel, ...(named ? [named] : [])].join(' · ')
  const work = workView(c, w)
  const mode = modeView(c.mode, w)
  return {
    ...(c.target ? { target: targetView(c.target, w) } : {}),
    ...(c.project
      ? {
          project: {
            label: c.project.name ?? w.chooseProject,
            spoken: `${w.project}: ${c.project.name ?? '—'}`,
            error,
            disabled: !!c.project.disabled,
          },
        }
      : {}),
    ...(error ? { projectNeeded: w.projectNeeded } : {}),
    ...(c.model
      ? {
          model: {
            label: modelLabel,
            spoken: `${w.modelAndThinking}: ${modelLabel}`,
            sheet: !!c.models?.length,
            disabled: !!o.disabled || !!c.modelDisabled || (!c.models?.length && !c.onModel),
          },
        }
      : {}),
    sheet: {
      title: w.model,
      models: c.models ?? [],
      ...(c.model?.id ? { current: c.model.id } : {}),
      rows: sheetRows(c, locale, w),
    },
    ...(work ? { work } : {}),
    ...(mode ? { mode } : {}),
  }
}
