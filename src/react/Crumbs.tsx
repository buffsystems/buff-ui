/** @jsxRuntime automatic */
import { Fragment, type ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { cx } from './cx.ts'

/**
 * Where the page stands (#1066): «Проект › Чат» over a chat, the same on every client. Each
 * step but the last is a link the host gives (an `<a>` or a router link); the last one is the
 * page itself, cut with an ellipsis where the bar is narrow.
 */
export function Crumbs({
  label,
  steps,
  current,
  icon,
  className,
}: {
  /** Names the trail for assistive tech: «Путь». */
  label: string
  /** The links up to the page, outermost first. */
  steps: ReactNode[]
  /** The page itself. */
  current: ReactNode
  /** Before the page's name: a chat's own icon (#1241). */
  icon?: ReactNode
  className?: string
}) {
  return (
    <nav aria-label={label} className={cx('ui-crumbs', className)}>
      {steps.map((step, i) => (
        <Fragment key={i}>
          <span className="ui-crumbs__step">{step}</span>
          <ChevronRight aria-hidden className="ui-crumbs__sep" />
        </Fragment>
      ))}
      {icon}
      <span className="ui-crumbs__current" aria-current="page">
        {current}
      </span>
    </nav>
  )
}
