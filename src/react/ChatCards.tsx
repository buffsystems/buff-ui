/** @jsxRuntime automatic */
import { useId, type ReactNode } from 'react'
import {
  BookmarkCheck,
  Check,
  Circle,
  CircleDot,
  FileText,
  ImageOff,
  ListChecks,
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

/**
 * A picture the agent drew or sent (#969), shown in the transcript itself: the image up to a
 * comfortable size, its name under it. While its bytes are on the way — a pulsing block of the
 * same place; when they cannot be had — the reason in that place. A press opens it larger.
 */
export function ImageCard({
  src,
  alt,
  name,
  meta,
  loading = false,
  problem,
  href,
  onOpen,
  openLabel,
  actions,
}: {
  /** The picture's address (an object URL, a data URL); absent while loading. */
  src?: string
  alt: string
  name: string
  meta?: string
  loading?: boolean
  /** Why there is no picture: «Не удалось загрузить». */
  problem?: string
  href?: string
  onOpen?: () => void
  /** Names the press: «Открыть картинку». */
  openLabel: string
  actions?: ReactNode
}) {
  const frame = src ? (
    <img className="ui-image-card__img" src={src} alt={alt} />
  ) : problem ? (
    <span className="ui-image-card__blank">
      <ImageOff aria-hidden />
      <span>{problem}</span>
    </span>
  ) : (
    <span className="ui-image-card__blank ui-skeleton" aria-busy={loading || undefined} />
  )
  const press = (e: React.MouseEvent) => {
    if (!onOpen || e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault()
    onOpen()
  }
  return (
    <figure className="ui-image-card">
      {href ? (
        <a
          className="ui-image-card__frame"
          href={href}
          aria-label={`${openLabel}: ${name}`}
          onClick={press}
        >
          {frame}
        </a>
      ) : (
        <button
          type="button"
          className="ui-image-card__frame"
          aria-label={`${openLabel}: ${name}`}
          onClick={onOpen}
        >
          {frame}
        </button>
      )}
      <figcaption className="ui-image-card__caption">
        <span className="ui-image-card__name">{name}</span>
        {meta && <span className="ui-image-card__meta">{meta}</span>}
        {actions && <span className="ui-image-card__actions">{actions}</span>}
      </figcaption>
    </figure>
  )
}

export interface TodoEntry {
  content: string
  status: 'pending' | 'in_progress' | 'completed'
}

const TODO_ICON = { pending: Circle, in_progress: CircleDot, completed: Check } as const

/** The agent's plan of work (#969): a titled list whose items say done, doing or still to do. */
export function TodoCard({
  title,
  progress,
  items,
  statusLabels,
}: {
  /** «План работы» */
  title: string
  /** «2 из 5» */
  progress?: string
  items: TodoEntry[]
  /** Read aloud with each item: its status in words. */
  statusLabels: Record<TodoEntry['status'], string>
}) {
  return (
    <section className="ui-todo">
      <header className="ui-todo__header">
        <ListChecks aria-hidden />
        <h3 className="ui-todo__title">{title}</h3>
        {progress && <span className="ui-todo__progress">{progress}</span>}
      </header>
      <ul className="ui-todo__list">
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
