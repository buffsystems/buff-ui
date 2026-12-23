// The agent's work in words (#969, plan §2.2–2.4). Pure: the dictionary is passed in — a
// client's own translator that knows the shared keys, or chatWords() of dictionary.ts.
import { sizeLabel } from '../download.ts'
import { isOneWindowsPath, pathName } from '../paths.ts'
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
  const path = /^[~./\w-]*\/[^\s]*$/.test(target) || isOneWindowsPath(target)
  const name = path ? pathName(target) : target
  return name.length > TARGET_MAX ? `${name.slice(0, TARGET_MAX - 1)}…` : name
}

/** Families whose running line names the target after the verb: «читает a.txt». */
const NAMES_TARGET = new Set<Step['family']>(['read', 'folder', 'edit', 'create', 'shell'])

const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1)

/** A connection's call as words: `search_issues`, `askWikiQuestion` → «search issues». */
const callWords = (call: string): string =>
  call
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_\-.]+/g, ' ')
    .trim()
    .toLowerCase()

/** An interim sentence longer than this is cut in the plate, on a word's end. */
export const HEADLINE_MAX = 140

/** A paragraph that is a rule, or a table by its pipes: nothing to read at a glance. */
const NOT_PROSE = /^([-*_]{3,}|\|[\s\S]*|[^\n]*\|[^\n]*\n\s*\|?\s*:?-{3,}[\s\S]*)$/

// No lookbehind and no dotAll here: the phone's engine is not to be trusted with either.
/** Emphasis around words goes, the words stay: `**x**`, `__x__`, `~~x~~`, `*x*`, `_x_`. */
const plainWords = (text: string): string =>
  text
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/(\*\*|__|~~)(\S|\S.*?\S)\1(?![\w.]\w)/g, '$2')
    .replace(/(^|[\s(«"])([*_])([^\s*_]|[^\s*_][^*_]*?[^\s*_])\2(?=$|[\s.,;:!?)»"])/g, '$1$3')
    // A formula's borders go, what is written between them stays (#1029); «$5 and $6» is none.
    .replace(/\\[()[\]]/g, '')
    .replace(/\$\$/g, '')
    .replace(/\$([^\s$]|[^\s$][^$\n]*?[^\s$])\$(?!\d)/g, '$1')

/** One paragraph as plain words: its rows joined — a list's items by «; » — and code kept as written. */
function plainBlock(block: string): string {
  const rows = block.split('\n').map((row) => {
    const item = /^\s*([-*+]|\d+[.)])\s+(\[[ xX]\]\s+)?/.exec(row)
    const text = item ? row.slice(item[0].length) : row.replace(/^\s*(#{1,6}\s+|>\s?)/, '')
    // What stands in a code span is not Markdown: `__init__.py` stays as it is.
    const plain = text
      .split(/(`[^`]*`)/)
      .map((part) =>
        part.startsWith('`') && part.length > 1 ? part.slice(1, -1) : plainWords(part),
      )
      .join('')
    return { text: plain.trim(), item: item !== null }
  })
  return rows
    .filter((row) => row.text)
    .map((row, i) => (i === 0 ? row.text : `${row.item ? '; ' : ' '}${row.text}`))
    .join('')
    .replace(/\s+/g, ' ')
}

const FENCE = /^\s*(```|~~~)/
const RULE = /^\s*([-*_]\s*){3,}$/
const TABLE_RULE = /^\s*\|?(\s*:?-{3,}:?\s*\|)+\s*(:?-{3,}:?)?\s*$/

/**
 * Everything the model said as plain text on one line (#1032: a found fragment, a preview) —
 * with the same marks removed as the plate's line, but nothing left out: code keeps its text
 * without the fence, a table's row is its cells through « · », a formula its source.
 */
export function plainText(markdown: string): string {
  const blocks: string[][] = [[]]
  for (const line of markdown.split('\n')) {
    if (FENCE.test(line) || RULE.test(line) || TABLE_RULE.test(line)) continue
    if (!line.trim()) blocks.push([])
    else if (/^\s*\|/.test(line))
      blocks[blocks.length - 1]!.push(
        line
          .replace(/^\s*\||\|\s*$/g, '')
          .split('|')
          .map((cell) => cell.trim())
          .filter(Boolean)
          .join(' · '),
      )
    else blocks[blocks.length - 1]!.push(line)
  }
  return blocks
    .map((rows) => plainBlock(rows.join('\n')))
    .filter(Boolean)
    .join(' ')
    .replace(/`+/g, '')
}

/** The paragraphs of prose in what the model said: a code block or a table is not one. */
const proseBlocks = (markdown: string): string[] =>
  markdown
    .replace(/(```|~~~)[\s\S]*?(\1|$)/g, '\n\n')
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter((block) => block && !NOT_PROSE.test(block))

/**
 * What the model said on its way, as one plain line (#1024): its first paragraph of prose — a
 * code block or a table says nothing at a glance, a heading alone gives way to the text under
 * it — without the Markdown marks, cut on a word's end. Empty — there is no prose in it.
 */
export function plainLine(markdown: string, max = HEADLINE_MAX): string {
  const blocks = proseBlocks(markdown)
  const prose = blocks.find(
    (block, i) => !/^#{1,6}\s[^\n]*$/.test(block) || i === blocks.length - 1,
  )
  if (!prose) return ''
  const line = plainBlock(prose)
  if (line.length <= max) return line
  const cut = line.slice(0, max - 1)
  const at = cut.lastIndexOf(' ')
  return `${(at > max / 2 ? cut.slice(0, at) : cut).replace(/[\s.,;:—–-]+$/, '')}…`
}

/**
 * A sentence of the model as a row of the chain: every paragraph of its prose, as plain as the
 * plate says it and not cut — the row shows it whole. Only code in it — its first line.
 */
export const noteLine = (markdown: string): string =>
  proseBlocks(markdown).map(plainBlock).filter(Boolean).join(' ') || markdown.trim().split('\n')[0]!

/** A step for the plate: under way — «Выполняет npm test», done — «Выполнил команду npm test». */
function stepLine(step: Step, t: Translate): string {
  const vars = { server: step.server ?? '', call: callWords(step.call ?? '') }
  if (step.status === 'running')
    return capital(
      step.target && NAMES_TARGET.has(step.family)
        ? `${t(`step.${step.family}.now`, vars)} ${brief(step.target.replace(/\s+/g, ' '))}`
        : t(`step.${step.family}.nowBare`, vars),
    )
  const words = stepWords(step, t, false)
  return [words.verb, words.target ? brief(words.target.replace(/\s+/g, ' ')) : null]
    .filter(Boolean)
    .join(' ')
}

export interface Headline {
  /** What it is made of: the model's own sentence, a step, or only a state. */
  kind: 'note' | 'step' | 'writing' | 'thinking' | 'waiting'
  text: string
}

/**
 * The plate of a turn under way (#1024): the latest thing a person understands — always
 * something. The first that there is: the wait for the person; the answer being written; the
 * model's latest sentence on its way; the step under way; the step done last; «Думает».
 */
export function headlineOf(turn: Turn, t: Translate): Headline {
  if (turn.status === 'waiting') return { kind: 'waiting', text: t('act.waiting') }
  if (turn.answer?.streaming) return { kind: 'writing', text: capital(t('act.writing')) }
  for (let i = turn.entries.length - 1; i >= 0; i--) {
    const entry = turn.entries[i]!
    const said = entry.kind === 'note' ? plainLine(entry.text) : ''
    if (said) return { kind: 'note', text: said }
  }
  let last: Step | undefined
  for (const entry of turn.entries) if (entry.kind === 'step') last = entry
  if (last) return { kind: 'step', text: stepLine(last, t) }
  return { kind: 'thinking', text: capital(t('act.thinking')) }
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
      return join(headlineOf(turn, t).text, clock(took))
    case 'waiting':
      return t('act.waiting')
    // A clock is for what still runs; a turn that ended says its time in words, however it ended.
    case 'stopped':
      return join(t(turn.idled ? 'act.idled' : 'act.stopped'), span(took, t), steps)
    case 'failed':
      return join(t('act.failed'), span(took, t), steps)
    case 'done':
      if (steps) return join(t('act.worked', { time: span(took, t) }), steps)
      if (turn.entries.some((e) => e.kind === 'thought'))
        return t('act.thought', { time: span(turn.thoughtMs || took, t) })
      return null
  }
}

/**
 * What a part of the work amounts to (#1064), as the window counts it: how many rounds the model
 * took («3 шага»), how many actions it made in them («5 действий»), and of which kinds, each
 * named once in the order it first came («Чтение, Поиск»). Every client shows the same badges
 * from here; a part with no actions has none.
 */
export interface WorkBadges {
  /** «3 шага» — the model's rounds. */
  rounds: string
  /** «5 действий» — the calls it made. */
  actions: string
  /** «Чтение, Поиск» */
  kinds: string
}

export function workBadges(turn: Turn, t: Translate, locale: Locale): WorkBadges | null {
  const steps = turn.entries.filter((e): e is Step => e.kind === 'step')
  if (steps.length === 0) return null
  const rounds = new Set(
    turn.entries.flatMap((e) => (e.kind === 'step' || e.kind === 'thought' ? [e.message] : [])),
  ).size
  const kinds = [...new Set(steps.map((s) => s.family))].map((family) => t(`kind.${family}`))
  return {
    rounds: plural('act.rounds', rounds, t, locale),
    actions: plural('act.actions', steps.length, t, locale),
    kinds: kinds.join(', '),
  }
}

/**
 * The words of a finished part's line, beside its badges: «Работал 50 с» — the time alone, the
 * counts are the badges'. null where `summaryLine` is the whole line (nothing to count).
 */
export function workedLine(turn: Turn, now: number, t: Translate): string | null {
  if (turn.steps === 0) return null
  const took = span((turn.endedAt ?? now) - turn.startedAt, t)
  switch (turn.status) {
    case 'done':
      return t('act.worked', { time: took })
    case 'stopped':
      return `${t(turn.idled ? 'act.idled' : 'act.stopped')} · ${took}`
    case 'failed':
      return `${t('act.failed')} · ${took}`
    default:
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

/** One block of what a step opens to: its title and the text under it, as code. */
export interface StepDetailWords {
  label: string
  text: string
  /** Said to a person (#1205): text that wraps, not a line of code cut at the screen's edge. */
  prose?: true
}

/**
 * What a step opens to (#1064), the same on every client: a command — as a console shows it,
 * the line that was run and what it printed; any other step — what it was given and what it
 * gave back; and what went wrong, where it did.
 */
export function stepDetails(step: Step, t: Translate): StepDetailWords[] {
  const blocks: StepDetailWords[] = []
  if (step.family === 'shell' && step.target)
    blocks.push({
      label: t('act.console'),
      text: [`$ ${step.target}`, step.output].filter(Boolean).join('\n'),
    })
  else {
    if (step.input) blocks.push({ label: t('act.input'), text: step.input })
    if (step.output) blocks.push({ label: t('act.output'), text: step.output })
  }
  // A failed step always says why (#1205): cut off with the turn — by what; else in its own words.
  const why = step.cutOff ? t(`act.cutOff.${step.cutOff}`) : step.error
  if (why) blocks.push({ label: t('act.error'), text: why, prose: true })
  else if (step.status === 'error' && !step.output)
    blocks.push({ label: t('act.error'), text: t('act.noReason'), prose: true })
  return blocks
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
