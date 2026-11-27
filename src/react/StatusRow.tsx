/** @jsxRuntime automatic */
import type { ReactNode } from 'react'
import { LoaderCircle, type LucideIcon } from 'lucide-react'
import { cx } from './cx.ts'

export type StatusRowTone = 'neutral' | 'warn' | 'crit'

/**
 * One line of state above the composer (#969): «Облачная машина запускается · 0:12», «Нет
 * связи — переподключаемся», a usage warning. A spinner while something is on its way, an icon
 * otherwise, at most one action at the end. It is a status to assistive tech: changing text is
 * announced politely — pass a clock through `aside`, which is not announced.
 */
export function StatusRow({
  tone = 'neutral',
  busy = false,
  icon: Icon,
  children,
  aside,
  action,
  className,
}: {
  tone?: StatusRowTone
  busy?: boolean
  icon?: LucideIcon
  children: ReactNode
  /** A running clock or a number beside the text; silent for a screen reader's live region. */
  aside?: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cx('ui-status-row', `ui-status-row--${tone}`, className)}>
      {busy ? (
        <LoaderCircle aria-hidden className="ui-spinner ui-status-row__icon" />
      ) : (
        Icon && <Icon aria-hidden className="ui-status-row__icon" />
      )}
      <p className="ui-status-row__text">
        <span role="status">{children}</span>
        {aside && <span className="ui-status-row__aside"> · {aside}</span>}
      </p>
      {action && <div className="ui-status-row__action">{action}</div>}
    </div>
  )
}
