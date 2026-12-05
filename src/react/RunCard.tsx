/** @jsxRuntime automatic */
import { useState } from 'react'
import { AlarmClock, ChevronLeft, ChevronRight, History, ShieldX } from 'lucide-react'
import { Button } from './Button.tsx'

export interface RunCardProps {
  /** «Автоматизация». */
  eyebrow: string
  /** The automation's name. */
  title: string
  /** «Запуск сегодня, 09:00 · Ежедневно в 09:00», or «… · удалена». */
  facts: string
  /** «Предыдущий» / «Следующий»: absent — there is no run that way, and no button either. */
  onPrevious?: () => void
  onNext?: () => void
  previousLabel: string
  nextLabel: string
  /** «Все запуски»: absent — the automation is gone and so is its history. */
  onAllRuns?: () => void
  allRunsLabel: string
  /** What the run asked for and was refused, as nobody was there to answer. */
  denied?: readonly string[]
  /** «Отклонено без вас: {n}». */
  deniedLabel?: string
}

/**
 * The head of an automation's run (#1100): which automation, which run, the way to the runs
 * before and after it and to all of them; and what the run was refused — an unattended run asks
 * nobody, its questions for access are turned down and the model goes on without.
 */
export function RunCard({
  eyebrow,
  title,
  facts,
  onPrevious,
  onNext,
  previousLabel,
  nextLabel,
  onAllRuns,
  allRunsLabel,
  denied = [],
  deniedLabel,
}: RunCardProps) {
  const [open, setOpen] = useState(false)
  return (
    <section aria-label={`${eyebrow}: ${title}`} className="ui-run-card">
      <div className="ui-run-card__head">
        <AlarmClock aria-hidden className="ui-run-card__icon" />
        <div className="ui-run-card__text">
          <span className="ui-run-card__eyebrow">{eyebrow}</span>
          <span className="ui-run-card__title">{title}</span>
          <span className="ui-run-card__facts">{facts}</span>
        </div>
      </div>
      <div className="ui-run-card__nav">
        {onPrevious && (
          <Button variant="ghost" size="sm" leadingIcon={ChevronLeft} onClick={onPrevious}>
            {previousLabel}
          </Button>
        )}
        {onNext && (
          <Button variant="ghost" size="sm" trailingIcon={ChevronRight} onClick={onNext}>
            {nextLabel}
          </Button>
        )}
        {onAllRuns && (
          <Button variant="ghost" size="sm" leadingIcon={History} onClick={onAllRuns}>
            {allRunsLabel}
          </Button>
        )}
      </div>
      {denied.length > 0 && deniedLabel && (
        <div className="ui-run-card__denied">
          <button
            type="button"
            className="ui-run-card__denied-toggle"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            <ShieldX aria-hidden />
            {deniedLabel}
            <ChevronRight aria-hidden className="ui-run-card__chevron" />
          </button>
          {open && (
            <ul className="ui-run-card__denied-list">
              {denied.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  )
}
