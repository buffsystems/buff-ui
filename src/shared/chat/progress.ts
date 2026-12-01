// What a running turn shows under its closed line (#1016, #1024): how many steps it has taken,
// the action now — unless the line itself already names it — and the model's words while it
// thinks, as claude.ai shows its thinking. Pure.
import { headlineOf, plural, stepWords, type StepWords } from './words.ts'
import type { Locale, Translate } from './dictionary.ts'
import type { StepFamily, Thought, Turn } from './turns.ts'

export interface TurnProgress {
  /** «5 шагов»; null before the first. */
  steps: string | null
  /** The step under way, else the one done last; null when the turn's line is that very step. */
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
  // The line says the model's sentence: the action goes under it. A line that is the step
  // itself is not said twice.
  const named = headlineOf(turn, t).kind === 'step'
  return {
    steps: steps.length ? plural('act.steps', steps.length, t, locale) : null,
    latest:
      last && !named
        ? { ...stepWords(last, t, false), family: last.family, running: last.status === 'running' }
        : null,
    thinking,
  }
}
