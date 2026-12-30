// A turn's work as a native timeline draws it (#972, shared since #1064 so the phone's stories and
// the phone itself word it from one place): the shared turn (turns.ts) put
// into the words of words.ts — one line, and under it steps in words, alike ones folded,
// a long list bounded, each thought of the model in its place (#1016); while it runs, its line
// is the latest thing a person understands (#1024) and, under the closed line, how far it got,
// the action now and what the model thinks. Pure.
import type { ActivityRow, ActivityStep, StepKind, TimelineItem } from '../chat-model.ts'
import type { Locale, Translate } from './dictionary.ts'
import { workOnce, type FoldMemo } from './fold-memo.ts'
import { progressOf } from './progress.ts'
import {
  boundEntries,
  groupEntries,
  targetParts,
  type Entry,
  type Step,
  type StepFamily,
  type StepGroup,
  type Thought,
  type Turn,
} from './turns.ts'
import {
  groupLabel,
  headlineOf,
  noteLine,
  plural,
  span,
  stepsNote,
  stepDetails,
  stepWords,
  summaryLine,
  workBadges,
  workedLine,
} from './words.ts'

export type ActivityItem = Extract<TimelineItem, { kind: 'activity' }>

const KIND: Partial<Record<StepFamily, StepKind>> = { webSearch: 'web', webOpen: 'web' }
const kindOf = (family: StepFamily): StepKind => KIND[family] ?? (family as StepKind)

function stepRow(step: Step, t: Translate): ActivityStep {
  const words = stepWords(step, t, false)
  const target = words.target ? targetParts(words.target) : undefined
  const details = stepDetails(step, t)
  return {
    kind: 'step',
    id: step.id,
    icon: kindOf(step.family),
    verb: words.verb,
    ...(target?.head ? { target: target.head } : {}),
    ...(target?.tail ? { targetTail: target.tail } : {}),
    ...(step.ms !== undefined ? { duration: span(step.ms, t) } : {}),
    status: step.status,
    ...(step.status !== 'done'
      ? { statusLabel: t(step.status === 'error' ? 'act.stepFailed' : 'act.stepRunning') }
      : {}),
    ...(details.length ? { details } : {}),
    ...(step.clipped ? { clipped: true } : {}),
  }
}

function row(entry: Entry | StepGroup, t: Translate, locale: Locale): ActivityRow {
  if (entry.kind === 'step') return stepRow(entry, t)
  if (entry.kind === 'group')
    return {
      kind: 'group',
      id: entry.id,
      icon: kindOf(entry.family),
      label: groupLabel(entry, t, locale),
      ...(entry.ms !== undefined ? { duration: span(entry.ms, t) } : {}),
      steps: entry.steps.map((step) => stepRow(step, t)),
    }
  if (entry.kind === 'thought') return thoughtRow(entry, t)
  // What the agent said on its way reads as a step: one plain line, as the turn's line says it.
  return {
    kind: 'step',
    id: entry.id,
    icon: 'note',
    verb: noteLine((entry as { text: string }).text),
    status: 'done',
  }
}

/**
 * A thought of the model in its place (#1016): «Размышляет» while it comes, «Думал 12 с» after.
 * A thought that is cut names itself: the screen asks for it whole by that id.
 */
function thoughtRow(thought: Thought, t: Translate): Extract<ActivityRow, { kind: 'thoughts' }> {
  const label = thought.streaming
    ? t('act.thinkingNow')
    : thought.ms !== undefined && thought.ms >= 1000
      ? t('act.thought', { time: span(thought.ms, t) })
      : t('act.reasoning')
  return {
    kind: 'thoughts',
    id: thought.id,
    label,
    markdown: thought.text.trim(),
    ...(thought.streaming ? { streaming: true } : {}),
    ...(thought.clipped ? { cut: thought.id } : {}),
  }
}

/**
 * A turn the person stopped, or one that failed, is asked again by its request; a used-up limit
 * fails again at once — no «retry» until it resets (R2-34).
 */
export const retries = (turn: Turn): boolean =>
  !!turn.user &&
  (turn.status === 'stopped' || turn.status === 'failed') &&
  turn.failure?.type !== 'provider.quota'

/**
 * The turn as one item; null — there was no work to speak of (an answer with neither steps nor
 * reasoning). `cards` — the steps the timeline shows as cards of their own (a helper's call):
 * they are counted in the line and left out of the rows. `newest` — the chat's last turn: stopped
 * or failed, it may be asked again.
 */
export function activityOf(
  turn: Turn,
  t: Translate,
  locale: Locale,
  cards: ReadonlySet<string> = new Set(),
  newest = false,
  memo?: FoldMemo,
): ActivityItem | null {
  return workOnce(memo, turn, locale, () => workOf(turn, t, locale, cards, newest))
}

function workOf(
  turn: Turn,
  t: Translate,
  locale: Locale,
  cards: ReadonlySet<string>,
  newest: boolean,
): ActivityItem | null {
  const running = turn.status === 'running'
  const now = turn.endedAt ?? turn.startedAt
  const whole = running ? t('act.running') : summaryLine(turn, now, t, locale)
  if (whole === null) return null
  // The counts are the badges' (#1064): beside them the line says the time alone.
  const badges = workBadges(turn, t, locale)
  const line = (badges && workedLine(turn, now, t)) || whole
  const shown = groupEntries(
    turn.entries.filter(
      (e) => !(e.kind === 'step' && cards.has(e.id)) && !(e.kind === 'thought' && !e.text.trim()),
    ),
  )
  const bounded = boundEntries(shown)
  const rows = shown.map((entry) => row(entry, t, locale))
  // Each thought says how long it took in its own title: the note does not repeat it.
  const note = stepsNote(turn, t, locale, true)
  const progress = progressOf(turn, t, locale)
  const latest = progress?.latest
    ? [progress.latest.verb, progress.latest.target].filter(Boolean).join(' ')
    : undefined
  const live = progress?.thinking
    ? turn.entries.find((e): e is Thought => e.kind === 'thought' && e.id === progress.thinking!.id)
    : undefined
  return {
    kind: 'activity',
    id: `${turn.id}:activity`,
    state: turn.status,
    line,
    ...(badges ? { badges: [badges.rounds, badges.actions], kinds: badges.kinds } : {}),
    ...(running ? { doing: headlineOf(turn, t).text } : {}),
    // The line's own pills count the steps (#1064): not said twice.
    ...(progress && ((progress.steps && !badges) || latest)
      ? {
          progress: {
            ...(progress.steps && !badges ? { steps: progress.steps } : {}),
            ...(latest ? { latest } : {}),
          },
        }
      : {}),
    ...(live ? { live: thoughtRow(live, t) } : {}),
    ...(note ? { note } : {}),
    ...(newest && retries(turn) ? { retry: true } : {}),
    ...(newest && turn.idled ? { reason: t('act.idled') } : {}),
    rows,
    ...(bounded.hidden.length
      ? {
          fold: {
            from: bounded.head.length,
            to: bounded.head.length + bounded.hidden.length,
            label: plural('act.more', bounded.hiddenSteps || bounded.hidden.length, t, locale),
          },
        }
      : {}),
  }
}
