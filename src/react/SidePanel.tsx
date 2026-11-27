/** @jsxRuntime automatic */
import type { ReactNode } from 'react'
import { ArrowLeft, X } from 'lucide-react'
import { cx } from './cx.ts'
import { IconButton } from './IconButton.tsx'
import { Tooltip } from './Tooltip.tsx'
import { useWords } from './words.ts'

/**
 * The panel beside the main content (#969): files, a preview, the steps of a run. One header
 * row — what it shows (a title, or a tab bar), its actions and the way out — over a body that
 * scrolls. As a `page` (a phone) the way out is «back» at the start; beside or over the
 * content it is a × at the end.
 */
export function SidePanel({
  title,
  heading,
  actions,
  page = false,
  onClose,
  closeLabel,
  flush = false,
  className,
  children,
}: {
  /** Names the panel; shown unless `heading` replaces it. */
  title: string
  /** What sits in the header instead of the title: a tab bar. */
  heading?: ReactNode
  /** Icon buttons before the way out. */
  actions?: ReactNode
  page?: boolean
  onClose: () => void
  closeLabel?: string
  /** The body without padding: a list or a preview that goes edge to edge. */
  flush?: boolean
  className?: string
  children: ReactNode
}) {
  const words = useWords()
  const label = closeLabel ?? (page ? words.back : words.close)
  const out = (
    <Tooltip content={label}>
      <IconButton icon={page ? ArrowLeft : X} aria-label={label} size="sm" onClick={onClose} />
    </Tooltip>
  )
  return (
    <section aria-label={title} className={cx('ui-side-panel', className)}>
      <header className="ui-side-panel__header">
        {page && out}
        <div className="ui-side-panel__heading">
          {heading ?? <h2 className="ui-side-panel__title">{title}</h2>}
        </div>
        {actions}
        {!page && out}
      </header>
      <div className={cx('ui-side-panel__body', flush && 'ui-side-panel__body--flush')}>
        {children}
      </div>
    </section>
  )
}
