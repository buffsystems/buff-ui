/** @jsxRuntime automatic */
import type { TimelineItem } from './model.ts'
import { Text } from '../../Text.tsx'

/**
 * Where the moment of the chat's last answer or part of the work stands (#1223): `inline` — in an
 * answer's own row of actions; `under` — a line under anything else the agent did; null — nowhere:
 * the person's words and a compaction say their own time, an answer being written needs none.
 */
export function momentPlace(last: TimelineItem | undefined): 'inline' | 'under' | null {
  if (!last || last.kind === 'user' || last.kind === 'compaction') return null
  if (last.kind !== 'assistant' || last.said) return 'under'
  return last.streaming ? null : 'inline'
}

/** «28 минут назад · 10:37» under the last part of the agent's work. */
export function LastMoment({ words }: { words: string }) {
  return (
    <Text variant="caption" tone="muted" testID="last-moment">
      {words}
    </Text>
  )
}
