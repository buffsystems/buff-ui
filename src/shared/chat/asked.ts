// The agent's questions to the person (#1093). Pure. A `question` call carries what was asked and,
// once answered, what was picked: the transcript keeps both as a card between the turn's work —
// what the agent did before it asked, what the person answered, what it did after.
import type { ToolPartRec } from './records.ts'

/** The calls by which the agent asks the person. */
export const ASK_TOOLS = new Set(['question'])

/** One question and its answer. */
export interface AskedItem {
  /** A very short label of what it is about: «Стек». */
  header?: string
  question: string
  /** What the person picked or wrote; empty — left unanswered. */
  answer: string[]
  /** The answer is the person's own words, not one of the offered options. */
  own?: boolean
}

/**
 * `waiting` — the dock asks it now; `dismissed` — the person closed the questions; `broken` — the
 * turn stopped before they answered (#1312).
 */
export type AskedStatus = 'waiting' | 'answered' | 'dismissed' | 'broken'

/** The engine's words for questions the person closed; any other error is not their doing. */
const DISMISSED = 'The user dismissed this question'

export interface AskedCall {
  status: AskedStatus
  items: AskedItem[]
  /** When it was asked and answered: the work before and after it is timed by these. */
  from: number
  to?: number
}

const record = (v: unknown): Record<string, unknown> =>
  typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {}
const text = (v: unknown): string | undefined =>
  typeof v === 'string' && v.trim() ? v.trim() : undefined

/** The model marks the option it recommends; the person's pick needs no such mark. */
const RECOMMENDED = /\s*\((recommended|рекомендуется)\)\s*$/i
export const pickLabel = (label: string): string => label.replace(RECOMMENDED, '')

const answersOf = (metadata: unknown): unknown[] | undefined => {
  const answers = record(metadata).answers
  return Array.isArray(answers) ? answers : undefined
}

export function questionsOf(part: ToolPartRec): AskedCall {
  const questions = record(part.state.input).questions
  const answers = answersOf(part.state.metadata)
  const status: AskedStatus =
    part.state.status === 'error'
      ? part.state.error?.message === DISMISSED
        ? 'dismissed'
        : 'broken'
      : part.state.status === 'completed'
        ? 'answered'
        : 'waiting'
  const items = (Array.isArray(questions) ? questions : []).flatMap((raw, n): AskedItem[] => {
    const q = record(raw)
    const question = text(q.question)
    if (!question) return []
    const offered = new Set(
      (Array.isArray(q.options) ? q.options : []).flatMap((o) => text(record(o).label) ?? []),
    )
    const picked = answers?.[n]
    const answer = (Array.isArray(picked) ? picked : []).flatMap((a) => text(a) ?? [])
    const own = answer.length > 0 && answer.some((a) => !offered.has(a))
    return [
      {
        ...(text(q.header) ? { header: text(q.header)! } : {}),
        question,
        answer: answer.map(pickLabel),
        ...(own ? { own } : {}),
      },
    ]
  })
  const from = part.time?.ran ?? part.time?.created ?? 0
  return {
    status,
    items,
    from,
    ...(part.time?.completed !== undefined ? { to: part.time.completed } : {}),
  }
}
