/** @jsxRuntime automatic */
import { useId, useState } from 'react'
import { Check, ChevronDown, CircleHelp } from 'lucide-react'
import { cx } from './cx.ts'
import { StatusDot } from './StatusDot.tsx'

const TONE = { waiting: 'info', answered: 'ok', dismissed: 'neutral', broken: 'neutral' } as const

export interface AskedRow {
  /** A very short label of what it is about. */
  header?: string
  question: string
  /** What the person picked or wrote; empty — no answer. */
  answer: string[]
  /** The person's own words, not an offered option. */
  own?: boolean
}

/**
 * The agent's questions in the transcript (#1093), the same in every client: the helper card's
 * frame between the turn's work. Answered, it is open — each question with what the person
 * picked; skipped or still waiting, it is folded to its head.
 */
export function AskedCard({
  title,
  status,
  statusLabel,
  rows,
  none,
  own,
  className,
}: {
  /** «Агент спросил» */
  title: string
  status: keyof typeof TONE
  /** Its state in words: «отвечено». */
  statusLabel: string
  rows: AskedRow[]
  /** The words for a question left without an answer. */
  none: string
  /** The mark of an answer in the person's own words. */
  own: string
  className?: string
}) {
  // Until the person folds or opens it, the card follows its state: open once answered.
  const [chosen, setOpen] = useState<boolean | null>(null)
  const open = chosen ?? status === 'answered'
  const body = useId()
  const about = rows.flatMap((row) => row.header ?? []).join(', ')
  return (
    <section
      className={cx('ui-asked', className)}
      data-status={status}
      data-open={(open && rows.length > 0) || undefined}
    >
      <button
        type="button"
        className="ui-asked__head"
        aria-expanded={open}
        aria-controls={open ? body : undefined}
        onClick={() => setOpen(!open)}
        disabled={rows.length === 0}
      >
        <StatusDot tone={TONE[status]} pulse={status === 'waiting'} />
        <CircleHelp aria-hidden className="ui-asked__icon" />
        <span className="ui-asked__text">
          <span className="ui-asked__title">{title}</span>
          {about && <span className="ui-asked__about">{about}</span>}
        </span>
        <span className="ui-asked__status">{statusLabel}</span>
        {rows.length > 0 && <ChevronDown aria-hidden className="ui-asked__chevron" />}
      </button>
      {open && rows.length > 0 && (
        <ol id={body} className="ui-asked__body">
          {rows.map((row, n) => (
            <li key={n} className="ui-asked__row">
              {row.header && <span className="ui-asked__header">{row.header}</span>}
              <p className="ui-asked__question">{row.question}</p>
              {row.answer.length > 0 ? (
                <p className="ui-asked__answer">
                  <Check aria-hidden className="ui-asked__check" />
                  <span>
                    {row.answer.join(', ')}
                    {row.own && <span className="ui-asked__own"> · {own}</span>}
                  </span>
                </p>
              ) : (
                <p className="ui-asked__answer ui-asked__answer--none">{none}</p>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
