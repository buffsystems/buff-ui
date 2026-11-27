/** @jsxRuntime automatic */
import type { ReactNode } from 'react'
import { cx } from './cx.ts'

/**
 * An app's sidebar (#969): a header (the brand and one action — collapse, close), a body that
 * scrolls, and a footer pinned under it (usage, the account). The body takes `Nav`s and lists.
 */
export function SidebarFrame({
  brand,
  action,
  footer,
  className,
  children,
}: {
  /** The product's mark and name; a link home. */
  brand: ReactNode
  /** One icon button at the header's end. */
  action?: ReactNode
  footer?: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cx('ui-sidebar', className)}>
      <div className="ui-sidebar__header">
        <div className="ui-sidebar__brand">{brand}</div>
        {action}
      </div>
      <div className="ui-sidebar__body">{children}</div>
      {footer && <div className="ui-sidebar__footer">{footer}</div>}
    </div>
  )
}

/** The mark and the name of the product in a sidebar's header. `children` is the name. */
export function SidebarBrand({ mark, children }: { mark: ReactNode; children: ReactNode }) {
  return (
    <>
      <span className="ui-sidebar__mark" aria-hidden>
        {mark}
      </span>
      <span className="ui-sidebar__name">{children}</span>
    </>
  )
}

/** A block of a sidebar's body that does not scroll away: the actions over the lists. */
export function SidebarSection({
  inset = false,
  className,
  children,
}: {
  /** Aligned with the rows' text, not their edges: a button or a note of its own. */
  inset?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cx('ui-sidebar__section', inset && 'ui-sidebar__section--inset', className)}>
      {children}
    </div>
  )
}

/** A quiet sentence in a sidebar: why the list is empty, what signing in gives. */
export function SidebarNote({ children }: { children: ReactNode }) {
  return <p className="ui-sidebar__note">{children}</p>
}

/**
 * The collapsed sidebar: a 56px column of icon buttons — the top ones (expand, new, search)
 * and the ones pinned to its end (usage, the account).
 */
export function SidebarRail({
  label,
  end,
  className,
  children,
}: {
  /** Names the rail for assistive tech. */
  label: string
  end?: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <nav aria-label={label} className={cx('ui-sidebar ui-sidebar--rail', className)}>
      <div className="ui-sidebar__rail-group">{children}</div>
      {end && <div className="ui-sidebar__rail-group ui-sidebar__rail-group--end">{end}</div>}
    </nav>
  )
}
