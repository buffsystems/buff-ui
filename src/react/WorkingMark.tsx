/** @jsxRuntime automatic */
import { Brain } from 'lucide-react'
import { cx } from './cx.ts'

/**
 * The one mark of work under way (#1065): the brand's brain breathing — the same mark the phone
 * shows (native `Spinner`) and Buff Code's splash. It stands where something is being done right
 * now: a turn's line at work, a step that still runs. Still when the person asked the system to
 * reduce motion. Sized by its context, or by `size`.
 */
export function WorkingMark({
  size,
  label,
  className,
}: {
  size?: number
  /** Said aloud where the mark alone tells the state; absent — the words beside it say it. */
  label?: string
  className?: string
}) {
  return (
    <Brain
      {...(label ? { role: 'status', 'aria-label': label } : { 'aria-hidden': true })}
      {...(size ? { size } : {})}
      className={cx('ui-working-mark', className)}
    />
  )
}
