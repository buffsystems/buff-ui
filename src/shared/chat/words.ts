// The agent's work in words (#969, plan §2.2–2.4). Pure: the dictionary is passed in — a
// client's own translator that knows the shared keys, or chatWords() of dictionary.ts.
import { sizeLabel } from '../download.ts'
import { pluralForm } from './plural.ts'
import type { Locale, Translate, Vars } from './dictionary.ts'
import type { Step, StepGroup, Turn } from './turns.ts'

/** `0:42`, `12:05`, `1:02:03` — for what is still running. */
export function clock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = String(total % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

/** «21 с», «1 мин 12 с», «1 ч 5 мин» — for what is over. Never «0 с». */
export function span(ms: number, t: Translate): string {
  const total = Math.max(1, Math.round(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  if (h) return m ? t('time.hm', { h, m }) : t('time.h', { h })
  if (m) return s ? t('time.ms', { m, s }) : t('time.m', { m })
  return t('time.s', { s })
}

/** The dictionary's plural form of `base` for `n` (keys `base.one|few|many|other`). */
export function plural<K extends string>(
  base: string,
  n: number,
  t: Translate<K>,
  locale: Locale,
  vars: Vars = {},
): string {
  return t(`${base}.${pluralForm(n, locale)}` as K, { n, ...vars })
}

const TARGET_MAX = 40
/** A target short enough for one line: a path by its last name, anything else cut. */
function brief(target: string): string {
  const name = /^[~./\w-]*\/[^\s]*$/.test(target)
    ? (target.split('/').filter(Boolean).at(-1) ?? target)
    : target
  return name.length > TARGET_MAX ? `${name.slice(0, TARGET_MAX - 1)}…` : name
}

/** Families whose running line names the target after the verb: «читает a.txt». */
const NAMES_TARGET = new Set<Step['family']>(['read', 'folder', 'edit', 'create', 'shell'])

/**
 * What is being done right now, for the running line — always something: the step that runs,
 * the answer being written, else «thinking» (the model is between steps, or reasoning).
 */
export function doingNow(turn: Turn, t: Translate): string {
  if (turn.answer?.streaming) return t('act.writing')
  const last = turn.entries.at(-1)
  if (last?.kind === 'note') return t('act.writing')
  if (last?.kind !== 'step' || last.status !== 'running') return t('act.thinking')
  const vars = { server: last.server ?? '' }
  if (last.target && NAMES_TARGET.has(last.family))
    return `${t(`step.${last.family}.now`, vars)} ${brief(last.target)}`
  return t(`step.${last.family}.nowBare`, vars)
}

/**
 * The one line of a turn's work; null — there was no work to speak of (an answer with neither
 * steps nor reasoning). `now` matters only while it runs.
 */
export function summaryLine(turn: Turn, now: number, t: Translate, locale: Locale): string | null {
  const took = (turn.endedAt ?? now) - turn.startedAt
  const steps = turn.steps ? plural('act.steps', turn.steps, t, locale) : null
  const join = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(' · ')
  switch (turn.status) {
    case 'running':
      return join(t('act.running'), clock(took), doingNow(turn, t))
    case 'waiting':
      return t('act.waiting')
    // A clock is for what still runs; a turn that ended says its time in words, however it ended.
    case 'stopped':
      return join(t('act.stopped'), span(took, t), steps)
    case 'failed':
      return join(t('act.failed'), span(took, t), steps)
    case 'done':
      if (steps) return join(t('act.worked', { time: span(took, t) }), steps)
      if (turn.entries.some((e) => e.kind === 'thought'))
        return t('act.thought', { time: span(turn.thoughtMs || took, t) })
      return null
  }
}

/** «2 шага не удались» — for the opened list's header; null when every step went through. */
export function failedNote(turn: Turn, t: Translate, locale: Locale): string | null {
  return turn.failedSteps ? plural('act.stepsFailed', turn.failedSteps, t, locale) : null
}

/**
 * Thinking shorter than this is the model's latency, not something a person learns from: the
 * plain view does not mention it. From here up it is named once, over the opened steps.
 */
export const THOUGHT_WORTH_MS = 5_000

/**
 * The quiet line over the opened steps: how long the model thought (the plain view only — with
 * the reasoning in sight its time is not repeated) and how many steps it got past.
 */
export function stepsNote(
  turn: Turn,
  t: Translate,
  locale: Locale,
  reasoningShown: boolean,
): string | null {
  const thought =
    !reasoningShown && turn.thoughtMs >= THOUGHT_WORTH_MS
      ? t('act.thought', { time: span(turn.thoughtMs, t) })
      : null
  return [thought, failedNote(turn, t, locale)].filter(Boolean).join(' · ') || null
}

const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1)

/** A connection's call as words: `search_issues`, `askWikiQuestion` → «search issues». */
const callWords = (call: string): string =>
  call
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_\-.]+/g, ' ')
    .trim()
    .toLowerCase()

export interface StepWords {
  verb: string
  target?: string
  /** The tool's own id: the detailed view only. */
  code?: string
}

/** A step's row: what was done (or is being done), on what. `verbose` adds the tool's id. */
export function stepWords(step: Step, t: Translate, verbose: boolean): StepWords {
  const code = verbose ? { code: step.tool } : {}
  const vars = { server: step.server ?? '', call: callWords(step.call ?? '') }
  if (step.status === 'running')
    return {
      verb: capital(t(`step.${step.family}.nowBare`, vars)),
      ...(step.target ? { target: step.target } : {}),
      ...code,
    }
  if (step.family === 'connection')
    return {
      verb: t(step.call ? 'step.connection.done' : 'step.connection.bare', vars),
      ...(step.target ? { target: step.target } : {}),
      ...code,
    }
  if (step.family === 'skill' && step.target)
    return { verb: t('step.skill.named', { name: step.target }), ...code }
  if (step.family === 'other' && verbose)
    return { verb: t('verbose.step', { id: step.tool }), ...code }
  return {
    verb: t(`step.${step.family}.done`, vars),
    ...(step.target ? { target: step.target } : {}),
    ...code,
  }
}

/** «Прочитал 12 файлов» — a folded run of alike steps. */
export function groupLabel(group: StepGroup, t: Translate, locale: Locale): string {
  return plural(`group.${group.family}`, group.steps.length, t, locale, {
    server: group.server ?? '',
  })
}

/**
 * «312 КБ», «1,2 МБ» — a file's size in the page's language: the design system's one formatter
 * (C1-09), so the web, the phone and the window say a size alike.
 */
export function sizeWords(bytes: number, _t: Translate, locale: Locale): string {
  return sizeLabel(bytes, locale)
}
