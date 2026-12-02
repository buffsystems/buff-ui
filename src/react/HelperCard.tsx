/** @jsxRuntime automatic */
import { useId, useState, type ReactNode } from 'react'
import { Bot, ChevronDown } from 'lucide-react'
import { cx } from './cx.ts'
import { StatusDot } from './StatusDot.tsx'

const TONE = { running: 'info', done: 'ok', error: 'crit' } as const

/**
 * A helper's card in the transcript (#1057), the same in every client: folded at first, its head
 * — who, what, how it goes — folds and opens it, and stays at the top of the view while its
 * result scrolls past. «Подробнее» under it opens the helper's own chat.
 */
export function HelperCard({
  agent,
  title,
  status,
  statusLabel,
  more,
  meta,
  defaultOpen = false,
  className,
  children,
}: {
  /** «general» */
  agent: string
  /** What it was asked to do, in a few words. */
  title?: string
  status: keyof typeof TONE
  /** Its state in words, for a screen reader: the dot only shows it. */
  statusLabel: string
  /** The way to the helper's chat: a link where there is an address, else a press. */
  more?: { label: string; href?: string; onOpen?: () => void }
  /** What the app adds to the head after the words: how far the helper got. */
  meta?: ReactNode
  defaultOpen?: boolean
  className?: string
  /** Its result; none yet — the head opens nothing. */
  children?: ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  const body = useId()
  const opens = children !== undefined && children !== null && children !== false
  const head = (
    <>
      <StatusDot tone={TONE[status]} pulse={status === 'running'} />
      <Bot aria-hidden className="ui-helper__icon" />
      <span className="ui-helper__text">
        <span className="ui-helper__agent">{agent}</span>
        {title && <span className="ui-helper__title">{title}</span>}
        <span className="ui-sr-only"> — {statusLabel}</span>
      </span>
      {meta}
      {opens && <ChevronDown aria-hidden className="ui-helper__chevron" />}
    </>
  )
  return (
    <div className={cx('ui-helper', className)} data-open={(opens && open) || undefined}>
      <section className="ui-helper__card">
        {opens ? (
          <button
            type="button"
            className="ui-helper__head"
            aria-expanded={open}
            aria-controls={open ? body : undefined}
            onClick={() => setOpen(!open)}
          >
            {head}
          </button>
        ) : (
          <div className="ui-helper__head">{head}</div>
        )}
        {opens && open && (
          <div id={body} className="ui-helper__body">
            {children}
          </div>
        )}
      </section>
      {more &&
        (more.href ? (
          <a
            className="ui-helper__more"
            href={more.href}
            onClick={(event) => {
              if (!more.onOpen || event.button !== 0 || event.metaKey || event.ctrlKey) return
              event.preventDefault()
              more.onOpen()
            }}
          >
            {more.label}
          </a>
        ) : (
          more.onOpen && (
            <button type="button" className="ui-helper__more" onClick={more.onOpen}>
              {more.label}
            </button>
          )
        ))}
    </div>
  )
}
