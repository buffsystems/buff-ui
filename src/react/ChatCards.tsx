/** @jsxRuntime automatic */
import { useId, useState, type ReactNode } from 'react'
import {
  BookmarkCheck,
  ChevronDown,
  CircleCheck,
  Clock,
  FileText,
  ListChecks,
  Play,
  type LucideIcon,
} from 'lucide-react'
import { cx } from './cx.ts'

/**
 * A file the agent handed over (#969), as a card in the transcript: an icon, the name, what it
 * is, and one press that opens it. `href` makes it a real link (a new tab opens the same file);
 * `actions` sit beside it (download). A file that is gone says so and opens nothing.
 */
export function FileCard({
  name,
  meta,
  note,
  icon: Icon = FileText,
  href,
  onOpen,
  missing,
  actions,
}: {
  name: string
  /** «PDF · 120 КБ» */
  meta?: string
  /** What the agent said about it. */
  note?: string
  icon?: LucideIcon
  href?: string
  onOpen?: () => void
  /** «Файл удалён» — shown in place of `meta`; the card is not pressable. */
  missing?: string
  actions?: ReactNode
}) {
  const body = (
    <>
      <span className="ui-file-card__icon">
        <Icon aria-hidden />
      </span>
      <span className="ui-file-card__text">
        <span className="ui-file-card__name">{name}</span>
        <span className="ui-file-card__meta">{missing ?? meta}</span>
        {note && <span className="ui-file-card__note">{note}</span>}
      </span>
    </>
  )
  return (
    <div className={cx('ui-file-card', missing && 'ui-file-card--missing')}>
      {missing ? (
        <div className="ui-file-card__main">{body}</div>
      ) : href ? (
        <a
          className="ui-file-card__main"
          href={href}
          onClick={(e) => {
            if (!onOpen || e.metaKey || e.ctrlKey || e.shiftKey) return
            e.preventDefault()
            onOpen()
          }}
        >
          {body}
        </a>
      ) : (
        <button type="button" className="ui-file-card__main" onClick={onOpen}>
          {body}
        </button>
      )}
      {actions && <div className="ui-file-card__actions">{actions}</div>}
    </div>
  )
}

export interface TodoEntry {
  content: string
  status: 'pending' | 'in_progress' | 'completed'
}

/** The phone's marks (#1043): done, in work, waiting. */
const TODO_ICON = { pending: Clock, in_progress: Play, completed: CircleCheck } as const

/**
 * The agent's to-do list (#969, #1043): one card in every client, after the phone's — its line
 * «Дела · 2 из 6 · the current item», then the items by the phone's marks. The line folds and
 * opens it; open at first in the transcript, folded as the strip over the box.
 */
export function TodoCard({
  title,
  progress,
  current,
  items,
  statusLabels,
  defaultOpen = true,
  className,
}: {
  /** «Дела» */
  title: string
  /** «2 из 6» */
  progress?: string
  /** The item in work, else the next one; «всё сделано» when none is left. */
  current?: string
  items: TodoEntry[]
  /** Read aloud with each item: its status in words. */
  statusLabels: Record<TodoEntry['status'], string>
  defaultOpen?: boolean
  className?: string
}) {
  const [open, setOpen] = useState(defaultOpen)
  const list = useId()
  return (
    <section className={cx('ui-todo', className)} data-open={open || undefined}>
      <button
        type="button"
        className="ui-todo__toggle"
        aria-expanded={open}
        aria-controls={open ? list : undefined}
        onClick={() => setOpen(!open)}
      >
        <ListChecks aria-hidden className="ui-todo__mark" />
        <span className="ui-todo__line">
          {[title, progress, current].filter(Boolean).join(' · ')}
        </span>
        <ChevronDown aria-hidden className="ui-todo__chevron" />
      </button>
      {open && (
        <ul id={list} className="ui-todo__list">
          {items.map((item, i) => {
            const Icon = TODO_ICON[item.status]
            return (
              <li key={i} className={cx('ui-todo__item', `ui-todo__item--${item.status}`)}>
                <Icon aria-hidden />
                <span>
                  {item.content}
                  <span className="ui-sr-only"> — {statusLabels[item.status]}</span>
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

/**
 * The plan «План» mode wrote (#969): a titled card in the transcript with the plan's text, so
 * the question docked under it stays a few lines tall. The text scrolls inside the card past
 * a window's half.
 */
export function PlanCard({ title, children }: { title: string; children: ReactNode }) {
  const heading = useId()
  return (
    <section className="ui-todo ui-plan-card">
      <header className="ui-todo__header">
        <ListChecks aria-hidden />
        <h3 className="ui-todo__title" id={heading}>
          {title}
        </h3>
      </header>
      {/* It scrolls on its own, so the keyboard reaches it too (a focusable named region). */}
      <div className="ui-plan-card__body" tabIndex={0} role="region" aria-labelledby={heading}>
        {children}
      </div>
    </section>
  )
}

/** «Сохранено в память: …» under an answer (#969), with a way to take it back. */
export function MemoryChip({
  label,
  text,
  action,
}: {
  /** «Сохранено в память» / «Убрано из памяти» */
  label: string
  /** What was saved. */
  text: string
  /** «Отменить» — a small button. */
  action?: ReactNode
}) {
  return (
    <div className="ui-memory-chip">
      <BookmarkCheck aria-hidden className="ui-memory-chip__icon" />
      <p className="ui-memory-chip__text">
        <span className="ui-memory-chip__label">{label}: </span>
        {text}
      </p>
      {action}
    </div>
  )
}
