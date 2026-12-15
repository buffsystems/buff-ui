/** @jsxRuntime automatic */
import { useLayoutEffect, useRef, type KeyboardEvent, type ReactNode, type Ref } from 'react'
import { ArrowUp, ListPlus, Square, type LucideIcon } from 'lucide-react'
import { markPieces } from '../shared/chat/attachment-marks.ts'
import { enterSends, isSendKey } from '../shared/send-key.ts'
import { cx } from './cx.ts'
import { Tooltip } from './Tooltip.tsx'

/** A touch keyboard has no Shift+Enter: there Enter is the line break and the button sends. */
const touchOnly = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(hover: none) and (pointer: coarse)').matches

export interface ComposerProps {
  value?: string
  onChange?: (value: string) => void
  /** Enter (without Shift) or the send button, when there is something to send. */
  onSubmit: () => void
  placeholder?: string
  /** Names the text box for assistive tech. */
  label?: string
  /**
   * The host's own editor in place of the text area (#1074): the desktop window's prompt editor
   * with its mentions and its shell mode. The editor keeps its text, its keys and its name; the
   * box keeps everything around it.
   */
  input?: ReactNode
  /** At the start of the row under the text: the «+» menu. */
  leading?: ReactNode
  /** Before the send button: the model chip. */
  trailing?: ReactNode
  /** The send button (a `SendButton`). */
  send: ReactNode
  /** Above the text, inside the box: attachment chips, the queue. */
  header?: ReactNode
  disabled?: boolean
  autoFocus?: boolean
  textareaRef?: Ref<HTMLTextAreaElement>
  /**
   * A list of suggestions is open for what is typed (a `ComposerSuggest`): the box says which
   * list it drives and which row is the current one, so the choice is read aloud while the
   * focus stays in the text.
   */
  suggest?: { listId: string; activeId?: string }
  /**
   * The numbers of the attachments this message holds (#1146): their marks in the text
   * («[Картинка 1]») are tinted, so a picture's place among the words is seen.
   */
  marks?: ReadonlySet<number>
  className?: string
}

/**
 * The message box of a chat (#969): a text area that grows with the text up to 40% of the
 * window and then scrolls, over one row of controls — a menu at the start, the model and the
 * send button at the end. With a real keyboard Enter sends and Shift+Enter breaks the line (while
 * an input method is composing, Enter belongs to it); on a touch keyboard Enter is the line break.
 */
export function Composer({
  value = '',
  onChange,
  onSubmit,
  placeholder,
  label,
  input,
  leading,
  trailing,
  send,
  header,
  disabled = false,
  autoFocus = false,
  textareaRef,
  suggest,
  marks,
  className,
}: ComposerProps) {
  const own = useRef<HTMLTextAreaElement | null>(null)
  const under = useRef<HTMLDivElement | null>(null)
  useLayoutEffect(() => {
    const el = own.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [value])
  const touch = touchOnly()
  const key = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!enterSends('web', touch) || !isSendKey({ ...e, isComposing: e.nativeEvent.isComposing }))
      return
    e.preventDefault()
    onSubmit()
  }
  const setRef = (el: HTMLTextAreaElement | null) => {
    own.current = el
    if (typeof textareaRef === 'function') textareaRef(el)
    else if (textareaRef) textareaRef.current = el
  }
  return (
    <form
      className={cx('ui-composer', disabled && 'ui-composer--disabled', className)}
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit()
      }}
      // A click on the box's own padding puts the caret in the text.
      onClick={(e) => {
        if (e.target === e.currentTarget) own.current?.focus()
      }}
    >
      {header && <div className="ui-composer__header">{header}</div>}
      {input ?? (
        <div className="ui-composer__field">
          {marks && marks.size > 0 && (
            <div ref={under} className="ui-composer__marks" aria-hidden>
              <MarkedWords text={value} marks={marks} />
            </div>
          )}
          <textarea
            ref={setRef}
            className="ui-composer__input"
            rows={1}
            value={value}
            placeholder={placeholder}
            aria-label={label}
            disabled={disabled}
            autoFocus={autoFocus}
            enterKeyHint={touch ? 'enter' : 'send'}
            {...(suggest
              ? {
                  'aria-haspopup': 'listbox' as const,
                  'aria-autocomplete': 'list' as const,
                  'aria-controls': suggest.listId,
                  'aria-activedescendant': suggest.activeId,
                }
              : {})}
            onChange={(e) => onChange?.(e.target.value)}
            onKeyDown={key}
            onScroll={(e) => {
              if (under.current) under.current.scrollTop = e.currentTarget.scrollTop
            }}
          />
        </div>
      )}
      <div className="ui-composer__row">
        <div className="ui-composer__leading">{leading}</div>
        <div className="ui-composer__trailing">
          {trailing}
          {send}
        </div>
      </div>
    </form>
  )
}

/** The text under the box's text, letter for letter: only the marks are painted (#1146). */
function MarkedWords({ text, marks }: { text: string; marks: ReadonlySet<number> }) {
  return (
    <>
      {markPieces(text, marks).map((piece, i) =>
        piece.kind === 'mark' ? (
          <mark key={i} className="ui-composer__mark">
            {piece.label}
          </mark>
        ) : (
          piece.text
        ),
      )}
      {/* A last empty line still takes its height. */}
      {'\u200b'}
    </>
  )
}

export type SendMode = 'send' | 'queue' | 'stop'

/**
 * The composer's one round button: send; while the agent works — a neutral stop when the box is
 * empty, «queue» when it has text. The label names what a press does.
 */
export function SendButton({
  mode = 'send',
  label,
  disabled = false,
  onClick,
  icon,
}: {
  mode?: SendMode
  label: string
  disabled?: boolean
  /** Stop has no form to submit: it is a plain button with this handler. */
  onClick?: () => void
  icon?: LucideIcon
}) {
  const Icon = icon ?? (mode === 'stop' ? Square : mode === 'queue' ? ListPlus : ArrowUp)
  return (
    <Tooltip content={label}>
      <button
        type={mode === 'stop' ? 'button' : 'submit'}
        className={cx('ui-send', `ui-send--${mode}`)}
        aria-label={label}
        aria-disabled={disabled || undefined}
        onClick={onClick}
      >
        <Icon aria-hidden />
      </button>
    </Tooltip>
  )
}

export interface SuggestItem {
  id: string
  /** «/plan» */
  label: string
  description?: string
}

/** The DOM id of a suggestion's row: what the box names as its current one. */
export const suggestOptionId = (listId: string, itemId: string): string => `${listId}-${itemId}`

/**
 * What the box offers for the text being typed (#969) — slash commands: a list over the
 * composer, driven from the text box (the focus never leaves it). The screen moves `active`
 * with the arrows and picks with Enter; a pointer picks by a press.
 */
export function ComposerSuggest({
  id,
  label,
  items,
  active,
  onActiveChange,
  onSelect,
  emptyText,
}: {
  /** The list's DOM id: pass the same to the composer's `suggest.listId`. */
  id: string
  /** Names the list: «Команды». */
  label: string
  items: SuggestItem[]
  /** The current row's id. */
  active?: string
  onActiveChange: (id: string) => void
  onSelect: (id: string) => void
  /** Shown when nothing matches. */
  emptyText: string
}) {
  return (
    <div className="ui-popover ui-composer-menu ui-suggest">
      <div id={id} role="listbox" aria-label={label} className="ui-command__list">
        {items.map((item) => (
          <div
            key={item.id}
            id={suggestOptionId(id, item.id)}
            role="option"
            aria-selected={item.id === active}
            data-active={item.id === active || undefined}
            className="ui-command__item"
            onMouseMove={(e) => {
              if (e.movementX === 0 && e.movementY === 0) return
              if (item.id !== active) onActiveChange(item.id)
            }}
            // The press must not take the focus out of the text box.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onSelect(item.id)}
          >
            <span className="ui-command__text">
              <span className="ui-command__label">{item.label}</span>
              {item.description && (
                <span className="ui-command__description">{item.description}</span>
              )}
            </span>
          </div>
        ))}
      </div>
      {items.length === 0 && (
        <div role="status" className="ui-command__empty">
          {emptyText}
        </div>
      )}
    </div>
  )
}
