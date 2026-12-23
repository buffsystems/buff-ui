/** @jsxRuntime automatic */
import {
  useEffect,
  useLayoutEffect,
  useRef,
  type HTMLAttributes,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
} from 'react'
import { ChevronRight, Layers } from 'lucide-react'
import { Slot, Slottable } from '@radix-ui/react-slot'
import { chatWords } from '../shared/chat/dictionary.ts'
import type { ChatIcon, ChatState } from '../shared/sidebar/menu.ts'
import { ChatIconMark } from './ChatIcon.tsx'
import { ChatStateIcon } from './ChatStateIcon.tsx'
import { cx } from './cx.ts'
import { InlineInput } from './InlineInput.tsx'
import { useLocale } from './locale.tsx'

/** How long a finger rests on a row before its menu opens, ms. */
const LONG_PRESS = 500
/** A finger that moved this far is scrolling the list, px. */
const SLOP = 10

export type ChatRowStatus = 'running' | 'waiting' | 'background' | 'unread'

export interface ChatRowProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'children'> {
  /** The row's name; while `editing`, the text the field starts with. */
  title: string
  /** The link itself — `<a href>` or a router link, given without content. */
  children: ReactElement
  /** The chat on screen. */
  current?: boolean
  /** A dot at the row's end: the agent works, waits for the person or for its background
   *  task, or finished unseen. */
  status?: ChatRowStatus
  /** What the dot says, for assistive tech: «Работает». */
  statusLabel?: string
  /**
   * The chat's state as the icon before its name (#1066) — the breathing brain, a question, a
   * dot, a check, a warning — where the row has no `mark` of its own. The icon is for the eye;
   * `stateLabel` says the state aloud beside the link, so the link stays named by the chat.
   */
  state?: ChatState
  /** «Агент работает» — said for a state worth hearing; leave out for a chat that just rests. */
  stateLabel?: string
  /**
   * The person's own icon (#1241), in place of `mark` and of the state's: the state goes to its
   * corner. `none` — an empty place while the chat rests, the state's own icon while it does not.
   */
  icon?: ChatIcon
  /** How many answers were not seen, on the own icon's corner; absent — a dot. */
  unread?: number
  /** A small glyph before the name: a pin, a branch. */
  mark?: ReactNode
  /** A quiet second line: the chat a branch came from. */
  hint?: ReactNode
  /**
   * When the chat last changed (#1066), at the row's end: «14:02», «вчера». The «…» takes its
   * place while the row is pointed at.
   */
  time?: string
  /** How many background tasks the chat holds (#1226): a mark with the count. */
  backgroundTasks?: number
  /** The row's «…» control (an icon button, usually a menu's trigger). */
  menu?: ReactNode
  /** The name is a field: Enter or leaving it commits, Escape cancels. */
  editing?: boolean
  onRename?: (title: string) => void
  onCancelRename?: () => void
  /** Names the field: «Название чата». */
  renameLabel?: string
  /** A finger held on the row (a phone has no right click). */
  onLongPress?: () => void
  /**
   * A dragged chat may land here (a project's row): `ready` while a drag is on, `over` while it
   * hovers this row — a drop now files it here.
   */
  drop?: 'ready' | 'over'
  /** This row is being dragged. */
  dragging?: boolean
  className?: string
}

/**
 * One chat in a sidebar's list (#969): a real link (a middle click opens a tab), a state dot,
 * and a «…» that shows under the pointer or with keyboard focus — and always under a finger.
 * Renaming happens in the row. Forwarded props (a context menu's trigger) land on the row.
 */
export function ChatRow({
  title,
  children,
  current = false,
  status,
  statusLabel,
  state,
  stateLabel,
  icon,
  unread,
  mark: stockMark,
  hint,
  time,
  backgroundTasks = 0,
  menu,
  editing = false,
  onRename,
  onCancelRename,
  renameLabel,
  onLongPress,
  drop,
  dragging = false,
  className,
  onContextMenu,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  ...props
}: ChatRowProps) {
  const words = chatWords(useLocale())
  const field = useRef<HTMLInputElement>(null)
  const press = useRef<{ timer: ReturnType<typeof setTimeout>; x: number; y: number } | null>(null)
  const held = useRef(false)
  useEffect(() => {
    if (!editing) return
    // After the menu that asked for it has closed and handed its focus back.
    const frame = setTimeout(() => {
      field.current?.focus()
      field.current?.select()
    }, 50)
    return () => clearTimeout(frame)
  }, [editing])
  useEffect(() => () => clearTimeout(press.current?.timer), [])
  // Enter or Escape removed the focused field: the focus comes back to the row's link — not to the
  // page or the drawer around it (WCAG 2.4.3); the «…» shows beside it while the row has focus. Not
  // the «…» itself: its tooltip would open and take the next Escape that should close a drawer. A
  // click elsewhere keeps its target.
  const stateMark = state && <ChatStateIcon state={state} />
  const mark = !icon ? (
    (stockMark ?? stateMark)
  ) : icon.type !== 'none' ? (
    <ChatIconMark icon={icon} state={state} unread={unread} />
  ) : state && state !== 'done' ? (
    stateMark
  ) : (
    <></>
  )
  const row = useRef<HTMLDivElement>(null)
  const wasEditing = useRef(editing)
  useLayoutEffect(() => {
    const left = wasEditing.current && !editing
    wasEditing.current = editing
    const here = row.current
    if (!left || !here) return
    const active = document.activeElement
    if (active && active !== document.body && !active.contains(here)) return
    here.querySelector<HTMLElement>('.ui-chat-row__link')?.focus()
  }, [editing])

  const release = () => {
    clearTimeout(press.current?.timer)
    press.current = null
  }
  const down = (e: PointerEvent) => {
    if (!onLongPress || e.pointerType === 'mouse') return
    held.current = false
    press.current = {
      x: e.clientX,
      y: e.clientY,
      timer: setTimeout(() => {
        held.current = true
        press.current = null
        onLongPress()
      }, LONG_PRESS),
    }
  }
  const move = (e: PointerEvent) => {
    const at = press.current
    if (at && Math.hypot(e.clientX - at.x, e.clientY - at.y) > SLOP) release()
  }

  return (
    <div
      {...props}
      ref={row}
      className={cx(
        'ui-chat-row',
        current && 'ui-chat-row--current',
        editing && 'ui-chat-row--editing',
        drop && `ui-chat-row--drop-${drop}`,
        dragging && 'ui-chat-row--dragging',
        className,
      )}
      // A wrapper's own handlers (a context menu's trigger) keep working beside the long press.
      onPointerDown={(e) => {
        onPointerDown?.(e)
        down(e)
      }}
      onPointerMove={(e) => {
        onPointerMove?.(e)
        move(e)
      }}
      onPointerUp={(e) => {
        onPointerUp?.(e)
        release()
      }}
      onPointerCancel={(e) => {
        onPointerCancel?.(e)
        release()
      }}
      // The press that opened the menu is not also a visit; nor is the system's own callout.
      onClickCapture={(e) => {
        if (!held.current) return
        held.current = false
        e.preventDefault()
        e.stopPropagation()
      }}
      onContextMenu={(e) => {
        if (onLongPress && (press.current || held.current)) e.preventDefault()
        onContextMenu?.(e)
      }}
    >
      {editing ? (
        <span className="ui-chat-row__link">
          {mark && <span className="ui-chat-row__mark">{mark}</span>}
          <InlineInput
            ref={field}
            className="ui-chat-row__field"
            aria-label={renameLabel}
            defaultValue={title}
            maxLength={200}
            onCommit={(value) => onRename?.(value)}
            onCancel={onCancelRename}
          />
        </span>
      ) : (
        <Slot className="ui-chat-row__link" aria-current={current ? 'page' : undefined}>
          <Slottable child={children}>
            {() => (
              <>
                {mark && <span className="ui-chat-row__mark">{mark}</span>}
                <span className="ui-chat-row__text">
                  <span className="ui-chat-row__title">{title}</span>
                  {hint && <span className="ui-chat-row__hint">{hint}</span>}
                </span>
              </>
            )}
          </Slottable>
        </Slot>
      )}
      {!editing && status && (
        <span
          className={cx('ui-chat-row__status', `ui-chat-row__status--${status}`)}
          role="img"
          aria-label={statusLabel}
        />
      )}
      {!editing && state && stateLabel && (
        <span className="ui-sr-only" role="img" aria-label={stateLabel} />
      )}
      {!editing && backgroundTasks > 0 && (
        <span
          className="ui-chat-row__tasks"
          role="img"
          aria-label={words('tasks.count', { n: backgroundTasks })}
        >
          <Layers aria-hidden />
          {backgroundTasks}
        </span>
      )}
      {!editing && time && <span className="ui-chat-row__time">{time}</span>}
      {!editing && menu && <span className="ui-chat-row__menu">{menu}</span>}
    </div>
  )
}

/**
 * A titled part of a sidebar's lists (#969): «Проекты», «Чаты», a project with its chats. The
 * heading folds the part; `action` is one control at the heading's end (a «+»).
 */
export function SidebarGroup({
  title,
  open,
  onOpenChange,
  action,
  icon,
  nested = false,
  className,
  children,
}: {
  title: string
  /** Leave `onOpenChange` out for a part that does not fold. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  action?: ReactNode
  /** Before the title: a project's folder. */
  icon?: ReactNode
  /** A row-sized heading inside another part: a project in «Проекты». */
  nested?: boolean
  className?: string
  children?: ReactNode
}) {
  const folds = Boolean(onOpenChange)
  const shown = !folds || open !== false
  return (
    <section
      aria-label={title}
      className={cx('ui-side-group', nested && 'ui-side-group--nested', className)}
    >
      <div className="ui-side-group__head">
        {folds ? (
          <button
            type="button"
            className="ui-side-group__toggle"
            aria-expanded={shown}
            onClick={() => onOpenChange?.(!shown)}
          >
            {icon}
            <span className="ui-side-group__title">{title}</span>
            {/* #1068: a project's folder is its state — closed or open; a chevron beside it
                would say the same twice and take the name's room. */}
            {!(nested && icon) && <ChevronRight aria-hidden className="ui-side-group__chevron" />}
          </button>
        ) : (
          <h2 className="ui-side-group__toggle ui-side-group__toggle--static">
            {icon}
            <span className="ui-side-group__title">{title}</span>
          </h2>
        )}
        {action}
      </div>
      {shown && children && <div className="ui-side-group__body">{children}</div>}
    </section>
  )
}

/** A date heading inside a list of chats: «Сегодня». */
export function SidebarDate({ children }: { children: ReactNode }) {
  return <h3 className="ui-side-group__date">{children}</h3>
}
