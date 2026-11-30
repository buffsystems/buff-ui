// What a running turn shows while its line is closed (#1016): how many steps it has taken, the
// latest of them, and the model's words while it thinks — as claude.ai shows its thinking. Pure.
import { plural, stepWords, type StepWords } from './words.ts'
import type { Locale, Translate } from './dictionary.ts'
import type { StepFamily, Thought, Turn } from './turns.ts'

export interface TurnProgress {
  /** «5 шагов»; null before the first. */
  steps: string | null
  /** The step under way, else the one done last. */
  latest: (StepWords & { family: StepFamily; running: boolean }) | null
  /** The model thinks right now: its words so far. */
  thinking: Pick<Thought, 'id' | 'text'> | null
}

/** null — the turn does not run, or there is nothing yet to show. */
export function progressOf(turn: Turn, t: Translate, locale: Locale): TurnProgress | null {
  if (turn.status !== 'running') return null
  const steps = turn.entries.filter((e) => e.kind === 'step')
  const last = steps.at(-1)
  const tail = turn.entries.at(-1)
  // The reasoning is «now» while it is the newest thing the turn has and no answer is written.
  const thinking =
    tail?.kind === 'thought' && tail.text.trim() && !turn.answer?.streaming
      ? { id: tail.id, text: tail.text }
      : null
  if (!last && !thinking) return null
  return {
    steps: steps.length ? plural('act.steps', steps.length, t, locale) : null,
    latest: last
      ? { ...stepWords(last, t, false), family: last.family, running: last.status === 'running' }
      : null,
    thinking,
  }
}
