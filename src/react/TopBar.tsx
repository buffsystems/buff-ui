/** @jsxRuntime automatic */
import type { ReactNode } from 'react'
import { cx } from './cx.ts'

/**
 * The bar over a phone's screen (#969): what opens the navigation, the screen's title, and a
 * couple of actions. 48px; the title is the page's heading and is cut with an ellipsis.
 */
export function TopBar({
  leading,
  title,
  trailing,
  className,
}: {
  /** The menu button, or «back». */
  leading?: ReactNode
  title?: ReactNode
  /** Icon buttons at the end: at most two and an overflow. */
  trailing?: ReactNode
  className?: string
}) {
  return (
    <header className={cx('ui-top-bar', className)}>
      {leading}
      <h1 className="ui-top-bar__title">{title}</h1>
      {trailing && <div className="ui-top-bar__trailing">{trailing}</div>}
    </header>
  )
}
