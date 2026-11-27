/** @jsxRuntime automatic */
import { useId, type ReactNode } from 'react'
import { ChevronRight, CircleAlert, Ellipsis, LoaderCircle, type LucideIcon } from 'lucide-react'
import { cx } from './cx.ts'

export type ActivityState = 'running' | 'done' | 'waiting' | 'stopped' | 'failed'

/**
 * What the agent did in one turn, as ONE line (#969): «Работает · 0:42 · читает a.txt» with a
 * light sweeping over it while it runs, «Работал 21 с · 9 шагов» after. Where there are steps
 * the line is a button that opens them under itself; opened, it stays pinned — a full-width
 * strip, with the list's own action («expand all») at its end — at the top of the scroller
 * while its steps are in view. Errors the agent recovered from never colour this line.
 */
export function ActivitySummary({
  state,
  icon: Icon,
  label,
  open = false,
  onOpenChange,
  action,
  children,
  className,
}: {
  state: ActivityState
  icon: LucideIcon
  /** The whole line as text. */
  label: string
  open?: boolean
  /** Absent — nothing to open: the line is plain text. */
  onOpenChange?: (open: boolean) => void
  /** At the end of the opened line, pinned with it: «Развернуть всё». */
  action?: ReactNode
  /** The steps (an `ActivityList`), rendered while open. */
  children?: ReactNode
  className?: string
}) {
  const region = useId()
  const line = (
    <>
      <Icon aria-hidden className="ui-activity__icon" />
      <span
        className="ui-activity__label ui-shimmer"
        data-active={state === 'running' || undefined}
      >
        {label}
      </span>
      {onOpenChange && <ChevronRight aria-hidden className="ui-activity__chevron" />}
    </>
  )
  return (
    <div
      className={cx('ui-activity', `ui-activity--${state}`, className)}
      data-open={open || undefined}
    >
      <div className="ui-activity__head">
        {onOpenChange ? (
          <button
            type="button"
            className="ui-activity__line"
            aria-expanded={open}
            aria-controls={open ? region : undefined}
            onClick={() => onOpenChange(!open)}
          >
            {line}
          </button>
        ) : (
          <p className="ui-activity__line">{line}</p>
        )}
        {open && action && <div className="ui-activity__action">{action}</div>}
      </div>
      {open && children && (
        <div id={region} className="ui-activity__steps">
          {children}
        </div>
      )}
    </div>
  )
}

/** The opened steps of a turn: an optional quiet header (a note, «expand all») over the list. */
export function ActivityList({
  label,
  note,
  action,
  children,
}: {
  /** Names the list: «Шаги». */
  label: string
  /** «2 шага не удались» — muted, never red. */
  note?: ReactNode
  /** «Развернуть всё». */
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="ui-steps">
      {(note || action) && (
        <div className="ui-steps__header">
          <span className="ui-steps__note">{note}</span>
          {action}
        </div>
      )}
      <ol className="ui-steps__list" aria-label={label}>
        {children}
      </ol>
    </div>
  )
}

export type StepStatus = 'running' | 'done' | 'error'

/**
 * One step: an icon of its kind, what was done, on what, how long, how it ended. With
 * `children` the row opens a panel under itself (what went in and what came out); with `onOpen`
 * alone a press takes the details elsewhere (a side panel).
 */
export function ActivityStep({
  icon: Icon,
  verb,
  target,
  targetTail,
  code,
  duration,
  status = 'done',
  statusLabel,
  open = false,
  onOpenChange,
  children,
}: {
  icon: LucideIcon
  /** «Прочитал файл» */
  verb: string
  /** A file, a command, a query — shown after the verb, cut with an ellipsis. */
  target?: string
  /** The end of the target that is never cut: a path's file name. The cut falls before it. */
  targetTail?: string
  /** The tool's own id, as secondary monospace: for the detailed view only. */
  code?: string
  /** «2 с» */
  duration?: string
  status?: StepStatus
  /** Says the status aloud where the icon alone does: «не удалось», «выполняется». */
  statusLabel?: string
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** The step's details, rendered while open. */
  children?: ReactNode
}) {
  const panel = useId()
  const row = (
    <>
      <Icon aria-hidden className="ui-step__icon" />
      <span className="ui-step__text">
        <span className="ui-step__verb">{verb}</span>
        {(target || targetTail) && (
          <span className="ui-step__target">
            {target && <span className="ui-step__target-head">{target}</span>}
            {targetTail && <span className="ui-step__target-tail">{targetTail}</span>}
          </span>
        )}
      </span>
      {code && <code className="ui-step__code">{code}</code>}
      {duration && <span className="ui-step__duration">{duration}</span>}
      {status === 'running' && <LoaderCircle aria-hidden className="ui-spinner ui-step__status" />}
      {status === 'error' && <CircleAlert aria-hidden className="ui-step__status" />}
      {status !== 'done' && statusLabel && <span className="ui-sr-only">{statusLabel}</span>}
      {onOpenChange && <ChevronRight aria-hidden className="ui-step__chevron" />}
    </>
  )
  return (
    <li className={cx('ui-step', `ui-step--${status}`)} data-open={open || undefined}>
      {onOpenChange ? (
        <button
          type="button"
          className="ui-step__row"
          aria-expanded={open}
          aria-controls={open ? panel : undefined}
          onClick={() => onOpenChange(!open)}
        >
          {row}
        </button>
      ) : (
        <div className="ui-step__row">{row}</div>
      )}
      {open && children && (
        <div id={panel} className="ui-step__panel">
          {children}
        </div>
      )}
    </li>
  )
}

/** A run of alike steps folded into one row — «Прочитал 12 файлов» — that opens in place. */
export function ActivityGroup({
  icon: Icon,
  label,
  duration,
  open,
  onOpenChange,
  children,
}: {
  icon: LucideIcon
  label: string
  duration?: string
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The folded `ActivityStep`s. */
  children: ReactNode
}) {
  const list = useId()
  return (
    <li className="ui-step ui-step--group" data-open={open || undefined}>
      <button
        type="button"
        className="ui-step__row"
        aria-expanded={open}
        aria-controls={open ? list : undefined}
        onClick={() => onOpenChange(!open)}
      >
        <Icon aria-hidden className="ui-step__icon" />
        <span className="ui-step__text">
          <span className="ui-step__verb">{label}</span>
        </span>
        {duration && <span className="ui-step__duration">{duration}</span>}
        <ChevronRight aria-hidden className="ui-step__chevron" />
      </button>
      {open && (
        <ol id={list} className="ui-steps__list ui-steps__list--nested">
          {children}
        </ol>
      )}
    </li>
  )
}

/**
 * The rows left out of a long list — «ещё 30 шагов» — as one row that brings them back in
 * place. A long chain stays a screen tall, and nothing in it is lost.
 */
export function ActivityMore({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <li className="ui-step ui-step--more">
      <button type="button" className="ui-step__row" aria-expanded={false} onClick={onClick}>
        <Ellipsis aria-hidden className="ui-step__icon" />
        <span className="ui-step__text">
          <span className="ui-step__verb">{label}</span>
        </span>
        <ChevronRight aria-hidden className="ui-step__chevron" />
      </button>
    </li>
  )
}

/** What a step took and gave, in the detailed view: a caption over monospace text. */
export function StepDetail({ label, children }: { label: string; children: string }) {
  return (
    <div className="ui-step-detail">
      <p className="ui-step-detail__label">{label}</p>
      <pre className="ui-step-detail__text" tabIndex={0}>
        {children}
      </pre>
    </div>
  )
}

/**
 * The model's reasoning between steps (#969), as it wrote it: a quiet block — small, muted, a
 * rule at its start — under a caption that says whose words these are. As a list item when it
 * sits among steps (`as="li"`); there the caption is said once over the list, and each block
 * only reads it aloud (`quiet`).
 */
export function ThinkingBlock({
  label,
  children,
  as: Tag = 'div',
  quiet = false,
}: {
  /** «Размышления модели» */
  label: string
  children: ReactNode
  as?: 'div' | 'li'
  /** The caption is not painted: the list's header already says whose words these are. */
  quiet?: boolean
}) {
  return (
    <Tag className="ui-thinking">
      <p className={quiet ? 'ui-sr-only' : 'ui-thinking__label'}>{label}</p>
      <div className="ui-thinking__text">{children}</div>
    </Tag>
  )
}
