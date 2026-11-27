/** @jsxRuntime automatic */
import { ArrowUp, X } from 'lucide-react'
import { cx } from './cx.ts'
import { IconButton } from './IconButton.tsx'
import { Tooltip } from './Tooltip.tsx'

export interface QueuedMessage {
  id: string
  text: string
}

/**
 * Messages that wait their turn (#969), above the composer: each a row with its first line, a
 * way to send it now (where offered) and ✕, which hands the text back to the box.
 */
export function QueueChips({
  label,
  note,
  items,
  removeLabel,
  onRemove,
  sendNowLabel,
  onSendNow,
  className,
}: {
  /** Names the list: «В очереди». */
  label: string
  /** Why they wait, shown once over the rows: «Облачная машина запускается». */
  note?: string
  items: QueuedMessage[]
  removeLabel: string
  onRemove: (id: string) => void
  sendNowLabel?: string
  onSendNow?: (id: string) => void
  className?: string
}) {
  if (items.length === 0) return null
  return (
    <div className={cx('ui-queue', className)}>
      {note && <p className="ui-queue__note">{note}</p>}
      <ul className="ui-queue__list" aria-label={label}>
        {items.map(({ id, text }) => (
          <li key={id} className="ui-queue__item">
            <span className="ui-queue__text">{text}</span>
            {onSendNow && sendNowLabel && (
              <Tooltip content={sendNowLabel}>
                <IconButton
                  icon={ArrowUp}
                  aria-label={sendNowLabel}
                  size="sm"
                  onClick={() => onSendNow(id)}
                />
              </Tooltip>
            )}
            <Tooltip content={removeLabel}>
              <IconButton
                icon={X}
                aria-label={removeLabel}
                size="sm"
                onClick={() => onRemove(id)}
              />
            </Tooltip>
          </li>
        ))}
      </ul>
    </div>
  )
}
