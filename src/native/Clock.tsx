/** @jsxRuntime automatic */
import { elapsedLabel } from '../shared/elapsed.ts'
import { useNow } from '../shared/use-now.ts'
import { Text } from './Text.tsx'

/**
 * The time since a moment, ticking by itself (#1303): the screen around it is not drawn again
 * every second for one line of digits.
 */
export function Clock({
  since,
  variant = 'label',
  label,
}: {
  since: number
  variant?: 'label' | 'body'
  /** How the time is said aloud; absent — as it is written. */
  label?: (time: string) => string
}) {
  const now = useNow()
  const time = elapsedLabel(now - since)
  return (
    <Text
      variant={variant}
      tone="muted"
      {...(label ? { accessibilityLabel: label(time) } : {})}
      style={{ fontVariant: ['tabular-nums'] }}
    >
      {time}
    </Text>
  )
}
