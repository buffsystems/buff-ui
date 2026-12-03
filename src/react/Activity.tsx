/** @jsxRuntime automatic */
import { Fragment, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Brain, ChevronRight, TriangleAlert, Ellipsis, type LucideIcon } from 'lucide-react'
import { cx } from './cx.ts'
import { WorkingMark } from './WorkingMark.tsx'

export type ActivityState = 'running' | 'done' | 'waiting' | 'stopped' | 'failed'

/**
 * What the agent did in one turn, as ONE line (#969): while it runs — the latest thing a person
 * understands (#1024: the model's own sentence, else the step in words) with a light sweeping
 * over it, cut with an ellipsis, and the clock that is never cut; «Работал 21 с · 9 шагов» after. Where there are steps
 * the line is a button that opens them under itself; opened, it stays pinned — a full-width
 * strip, with the list's own action («expand all») at its end — at the top of the scroller
 * while its steps are in view. Errors the agent recovered from never colour this line.
 */
export function ActivitySummary({
  state,
  icon: Icon,
  label,
  said,
  badges,
  kinds,
  meta,
  open = false,
  onOpenChange,
  action,
  children,
  className,
}: {
  state: ActivityState
  icon: LucideIcon
  /** The whole line as text; while it runs — what is being done, cut where it does not fit. */
  label: string
  /** Said before the label, not shown: «Работает» — what the sweeping light says to the eye. */
  said?: string
  /** What the part amounts to (#1064), as pills after the label: «3 шага», «5 действий». */
  badges?: string[]
  /** The kinds of its actions, after the pills, cut where they do not fit: «Чтение, Поиск». */
  kinds?: string
  /** After the label, never cut: the running turn's clock. */
  meta?: string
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
  // With pills the line is several pieces. Its name is what it shows (#1076, «label in name»):
  // the pieces are kept apart for a screen reader by an unseen « · », never by a name of its own.
  const apart = <span className="ui-sr-only"> · </span>
  const line = (
    <>
      {/* At work, the mark is the same everywhere (#1065): the breathing brain. */}
      {state === 'running' ? (
        <WorkingMark className="ui-activity__icon" />
      ) : (
        <Icon aria-hidden className="ui-activity__icon" />
      )}
      {said && <span className="ui-sr-only">{said}: </span>}
      <span
        className="ui-activity__label ui-shimmer"
        data-active={state === 'running' || undefined}
      >
        {label}
      </span>
      {(badges?.length || kinds) && (
        <span className="ui-activity__counts">
          {badges?.map((badge) => (
            <Fragment key={badge}>
              {apart}
              <span className="ui-badge ui-badge--neutral ui-badge--sm">{badge}</span>
            </Fragment>
          ))}
          {kinds && (
            <>
              {apart}
              <span className="ui-activity__kinds">{kinds}</span>
            </>
          )}
        </span>
      )}
      {/* The clock ticks each second: it is seen, not said. */}
      {meta && (
        <span className="ui-activity__meta" aria-hidden>
          {meta}
        </span>
      )}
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
  wrap = false,
  open = false,
  onOpenChange,
  children,
}: {
  icon: LucideIcon
  /** «Прочитал файл» */
  verb: string
  /** The words are a sentence, not a verb: shown whole, on as many lines as they take. */
  wrap?: boolean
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
      {status === 'running' && <WorkingMark className="ui-step__status" />}
      {status === 'error' && <TriangleAlert aria-hidden className="ui-step__status" />}
      {status !== 'done' && statusLabel && <span className="ui-sr-only">{statusLabel}</span>}
      {onOpenChange && <ChevronRight aria-hidden className="ui-step__chevron" />}
    </>
  )
  return (
    <li
      className={cx('ui-step', `ui-step--${status}`, wrap && 'ui-step--wrap')}
      data-open={open || undefined}
    >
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
 * The model's reasoning as claude.ai shows it (#1016): its title and, under it, a window of a
 * few lines that follows the newest words while they come and can be scrolled back; a press
 * opens the whole text, «Свернуть» brings the window back.
 */
export function ThoughtPeek({
  title,
  text,
  streaming = false,
  expandLabel,
  collapseLabel,
  defaultOpen = false,
  children,
  as: Tag = 'div',
}: {
  /** «Размышляет» while it comes, «Думал 12 с» after. */
  title: string
  text: string
  streaming?: boolean
  /** «Развернуть» — the head's word while the window shows. */
  expandLabel: string
  /** «Свернуть» */
  collapseLabel: string
  /** The view that shows the reasoning opens it whole at once. */
  defaultOpen?: boolean
  /** Opened whole, the reasoning as the model formatted it (a `Markdown`); absent — `text`. */
  children?: ReactNode
  as?: 'div' | 'li'
}) {
  const [whole, setWhole] = useState(defaultOpen)
  const box = useRef<HTMLDivElement>(null)
  const region = useId()
  // The window keeps its newest words in sight, as they come.
  useLayoutEffect(() => {
    const el = box.current
    if (el && !whole) el.scrollTop = el.scrollHeight
  }, [text, whole])
  return (
    <Tag className="ui-thought" data-whole={whole || undefined}>
      {/* The head is the button: its words are what it is called (WCAG 2.5.3). */}
      <button
        type="button"
        className="ui-thought__head"
        aria-expanded={whole}
        aria-controls={region}
        onClick={() => setWhole(!whole)}
      >
        {/* Reasoning that still comes carries the mark of work (#1065), as on the phone. */}
        {streaming ? (
          <WorkingMark className="ui-thought__icon" />
        ) : (
          <Brain aria-hidden className="ui-thought__icon" />
        )}
        <span className="ui-thought__title ui-shimmer" data-active={streaming || undefined}>
          {title}
        </span>
        <span className="ui-thought__toggle">{whole ? collapseLabel : expandLabel}</span>
      </button>
      {/* A press on the window opens it too — a pointer's shortcut; the keyboard has the head.
          The window scrolls: it takes the focus, so the keyboard scrolls it too. */}
      <div
        id={region}
        ref={box}
        className={whole ? 'ui-thought__text' : 'ui-thought__text ui-thought__text--peek'}
        {...(whole
          ? {}
          : { role: 'group', 'aria-label': title, tabIndex: 0, onClick: () => setWhole(true) })}
      >
        {whole && children ? children : text}
      </div>
    </Tag>
  )
}

/** What a running turn got to, under its closed line (#1016): «5 шагов · Выполняет npm test». */
export function ActivityProgress({
  label,
  steps,
  latest,
}: {
  /** «Ход работы» — the row read aloud. */
  label: string
  steps: string | null
  latest: { verb: string; target?: string } | null
}) {
  if (!steps && !latest) return null
  return (
    <p className="ui-activity__progress" aria-label={label}>
      {steps && <span className="ui-activity__progress-count">{steps}</span>}
      {latest && (
        <span className="ui-activity__progress-latest">
          {latest.verb}
          {latest.target && <code className="ui-activity__progress-target">{latest.target}</code>}
        </span>
      )}
    </p>
  )
}
