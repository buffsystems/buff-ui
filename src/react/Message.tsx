/** @jsxRuntime automatic */
import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cx } from './cx.ts'
import { Markdown } from './Markdown.tsx'
import { Tooltip } from './Tooltip.tsx'
import { useWords } from './words.ts'

/** A person's text longer than this is folded behind «show more». */
const FOLD_CHARS = 1200

/**
 * The person's message (#969): a neutral bubble at the end of the row, read as Markdown like an
 * answer (#1002) with their own line breaks kept. A very long one is folded with «Показать полностью»; attachments sit under the text,
 * actions under the bubble.
 */
export function UserMessage({
  text,
  attachments,
  actions,
  marked,
  marks,
  onMark,
  className,
}: {
  text: string
  /** The numbers of its attachments (#1146): their marks in the text are presses. */
  marks?: ReadonlySet<number>
  /** A press on mark `n`: the host opens that attachment. */
  onMark?: (n: number) => void
  /** Files sent with it (an `AttachmentChips` without remove buttons). */
  attachments?: ReactNode
  /** A `MessageActions`. */
  actions?: ReactNode
  /**
   * The message is being edited in the box: its bubble is outlined and this line («Изменяется»)
   * stands under it in place of the actions.
   */
  marked?: string
  className?: string
}) {
  const w = useWords()
  const long = text.length > FOLD_CHARS
  const [whole, setWhole] = useState(false)
  return (
    <div className={cx('ui-msg ui-msg--user', marked && 'ui-msg--marked', className)}>
      <div className="ui-msg__bubble">
        {text && (
          <div
            className={cx(
              'ui-msg__text ui-msg__text--md',
              long && !whole && 'ui-msg__text--folded',
            )}
          >
            {/* Formulas are for answers: the person's own LaTeX is shown as typed (#1038). */}
            <Markdown
              source={text}
              math={false}
              {...(marks ? { marks } : {})}
              {...(onMark ? { onMark } : {})}
            />
          </div>
        )}
        {long && (
          <button
            type="button"
            className="ui-msg__more"
            aria-expanded={whole}
            onClick={() => setWhole((v) => !v)}
          >
            {whole ? w.showLess : w.showMore}
          </button>
        )}
        {attachments}
      </div>
      {marked ? <p className="ui-msg__mark">{marked}</p> : actions}
    </div>
  )
}

/** The agent's answer (#969): prose on the page itself, no bubble; cards and actions under it. */
export function AssistantMessage({
  children,
  actions,
  className,
}: {
  /** A `Markdown`, cards, a status. */
  children: ReactNode
  actions?: ReactNode
  className?: string
}) {
  return (
    <div className={cx('ui-msg ui-msg--assistant', className)}>
      <div className="ui-msg__body">{children}</div>
      {actions}
    </div>
  )
}

export interface MessageAction {
  id: string
  icon: LucideIcon
  /** The button's name and tooltip. */
  label: string
  onSelect: () => void
  disabled?: boolean
}

/**
 * The actions of one message (#969): copy, retry, edit, branch, share — a toolbar that is ONE
 * stop in the tab order; arrow keys, Home and End move inside it. With a mouse it shows when
 * the message is hovered or holds the focus; under a finger it is always there.
 */
export function MessageActions({
  label,
  items,
  aside,
  always = false,
  className,
}: {
  /** Names the toolbar: «Действия с ответом». */
  label: string
  items: MessageAction[]
  /** After the buttons: the time, the model's tier. */
  aside?: ReactNode
  /** Shown without a hover: the newest answer keeps its actions in sight. */
  always?: boolean
  className?: string
}) {
  const [current, setCurrent] = useState(0)
  const bar = useRef<HTMLDivElement>(null)
  const at = Math.min(current, Math.max(0, items.length - 1))
  const move = (to: number) => {
    const next = (to + items.length) % items.length
    setCurrent(next)
    bar.current?.querySelectorAll<HTMLButtonElement>('button')[next]?.focus()
  }
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const step: Record<string, number | undefined> = {
      ArrowRight: at + 1,
      ArrowLeft: at - 1,
      Home: 0,
      End: items.length - 1,
    }
    const to = step[e.key]
    if (to === undefined) return
    e.preventDefault()
    move(to)
  }
  if (items.length === 0 && !aside) return null
  return (
    <div className={cx('ui-msg-actions', always && 'ui-msg-actions--always', className)}>
      <div
        ref={bar}
        role="toolbar"
        aria-label={label}
        className="ui-msg-actions__bar"
        onKeyDown={key}
      >
        {items.map(({ id, icon: Icon, label: name, onSelect, disabled }, i) => (
          <Tooltip key={id} content={name}>
            <button
              type="button"
              className="ui-btn ui-btn--icon ui-btn--ghost ui-btn--sm"
              aria-label={name}
              aria-disabled={disabled || undefined}
              tabIndex={i === at ? 0 : -1}
              onFocus={() => setCurrent(i)}
              onClick={() => !disabled && onSelect()}
            >
              <Icon aria-hidden />
            </button>
          </Tooltip>
        ))}
      </div>
      {aside && <span className="ui-msg-actions__aside">{aside}</span>}
    </div>
  )
}
