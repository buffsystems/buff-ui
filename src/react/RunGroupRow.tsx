/** @jsxRuntime automatic */
import type { ReactElement, ReactNode } from 'react'
import { AlarmClock, ChevronRight } from 'lucide-react'
import type { ChatState } from '../shared/sidebar/menu.ts'
import { ChatRow } from './ChatRow.tsx'
import { ChatStateIcon } from './ChatStateIcon.tsx'

export interface RunGroupRowProps {
  /** The automation's name. */
  title: string
  /** The link to the newest run — `<a href>` or a button, given without content. */
  children: ReactElement
  /** The second line: how many runs, and whether the automation is paused or gone. */
  hint: string
  /** The newest run's state: an alarm clock while it rests, its icon while it needs the eye. */
  state?: ChatState
  stateLabel?: string
  /** When the newest run changed. */
  time?: string
  /** How many background tasks its runs hold (#1226). */
  backgroundTasks?: number
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Names the fold button: «Запуски: Сводка почты». */
  toggleLabel: string
  /** The newest run is on screen. */
  current?: boolean
  /** The runs, shown while open: rows and, past the newest ones, a link to them all. */
  runs?: ReactNode
}

/**
 * The runs of one automation as one row of a sidebar's list (#1100): the row opens the newest
 * run, the chevron unfolds the runs under it. It stays when the automation is paused or deleted —
 * the runs are what already happened.
 */
export function RunGroupRow({
  title,
  children,
  hint,
  state,
  stateLabel,
  time,
  backgroundTasks,
  open,
  onOpenChange,
  toggleLabel,
  current,
  runs,
}: RunGroupRowProps) {
  const resting = !state || state === 'done'
  return (
    <div className="ui-run-group">
      <div className="ui-run-group__head">
        <ChatRow
          title={title}
          hint={hint}
          current={current}
          mark={resting ? <AlarmClock aria-hidden /> : <ChatStateIcon state={state} />}
          {...(!resting && stateLabel ? { state, stateLabel } : {})}
          time={time}
          backgroundTasks={backgroundTasks}
        >
          {children}
        </ChatRow>
        <button
          type="button"
          className="ui-run-group__toggle"
          aria-expanded={open}
          aria-label={toggleLabel}
          onClick={() => onOpenChange(!open)}
        >
          <ChevronRight aria-hidden />
        </button>
      </div>
      {open && runs && <div className="ui-run-group__runs">{runs}</div>}
    </div>
  )
}
