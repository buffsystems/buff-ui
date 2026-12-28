/** @jsxRuntime automatic */
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from 'react'
import { flushSync } from 'react-dom'
import {
  ArrowDown,
  ChevronDown,
  ChevronUp,
  CircleSlash,
  CircleX,
  type LucideIcon,
} from 'lucide-react'
import { Button } from './Button.tsx'
import { IconButton } from './IconButton.tsx'
import { cx } from './cx.ts'
import { OWN_CHANGE_EVENT } from './own-change.ts'
import { Field, Textarea } from './Field.tsx'
import { Skeleton, SkeletonBlock } from './Skeleton.tsx'
import { Spinner } from './Spinner.tsx'

/**
 * How a turn ended when it did not end with an answer (#969): «Остановлено вами · 0:09 ·
 * 3 шага» with what to do next. Neutral for a stop — the person did it. A failed turn reads top
 * to bottom: how it ended, why (a callout, `children`), what to do.
 */
export function TurnStatus({
  tone,
  label,
  actions,
  children,
}: {
  tone: 'stopped' | 'failed'
  /** Left out where the line above already says it (an activity line): the actions stand alone. */
  label?: string
  /** «Повторить», «Изменить запрос». */
  actions?: ReactNode
  /** The failure in words: a `Callout`. */
  children?: ReactNode
}) {
  const Icon = tone === 'failed' ? CircleX : CircleSlash
  const buttons = actions && <div className="ui-turn-status__actions">{actions}</div>
  return (
    <div className={cx('ui-turn-status', `ui-turn-status--${tone}`)}>
      {(label || (buttons && !children)) && (
        <div className="ui-turn-status__row">
          {label && (
            <>
              <Icon aria-hidden className="ui-turn-status__icon" />
              <p className="ui-turn-status__label">{label}</p>
            </>
          )}
          {!children && buttons}
        </div>
      )}
      {children}
      {children && buttons}
    </div>
  )
}

/** A quiet service line between messages (#969): the history was compacted, a mode changed. */
export function NoticeRow({
  icon: Icon,
  children,
  action,
}: {
  icon?: LucideIcon
  children: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="ui-notice-row">
      {Icon && <Icon aria-hidden className="ui-notice-row__icon" />}
      <p className="ui-notice-row__text">{children}</p>
      {action}
    </div>
  )
}

/**
 * A question the agent waits on (#969), docked above the composer: a title, what it asks, the
 * fields, and the buttons — ONE primary that answers, a quiet one that declines, and between
 * them whatever else the question offers (`extra`). A connection's sign-in arrives this way.
 * Long content scrolls inside the dock, the buttons stay in sight. Once answered, with
 * `sendingLabel`, it says the answer is on its way instead of showing the question (#1236).
 * The arrow by the title folds it to the title (#1240), so the messages above can be read before
 * the answer; the caller keeps the fields' values, so they are there when it opens again. The arrow
 * and the folded line are one disclosure: named by the title, open or closed by `aria-expanded`.
 */
export function FormDock({
  title,
  description,
  children,
  submitLabel,
  cancelLabel,
  extra,
  onSubmit,
  onCancel,
  busy = false,
  sendingLabel,
  problem,
}: {
  title: string
  description?: ReactNode
  /** The fields. */
  children?: ReactNode
  submitLabel: string
  cancelLabel: string
  /** Between «decline» and the primary: another way to answer (an outline `Button`). */
  extra?: ReactNode
  onSubmit: () => void
  onCancel: () => void
  busy?: boolean
  /** «Отправляем ответ…», shown while `busy`; the caller keeps the fields' values. */
  sendingLabel?: string
  /** Why the answer was not taken, by the buttons. */
  problem?: ReactNode
}) {
  const [folded, setFolded] = useState(false)
  const arrow = useRef<HTMLButtonElement>(null)
  // The pressed arrow leaves with its shape of the dock: the focus goes to the other one.
  const flip = (to: boolean) => {
    flushSync(() => setFolded(to))
    arrow.current?.focus()
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!busy) onSubmit()
  }
  if (busy && sendingLabel)
    return (
      <section className="ui-form-dock" aria-label={title}>
        <div className="ui-form-dock__body">
          <h2 className="ui-form-dock__title">{title}</h2>
          <Skeleton className="ui-transcript-skeleton__line" />
          <Skeleton className="ui-transcript-skeleton__line ui-transcript-skeleton__line--mid" />
          <p className="ui-form-dock__sending">
            <Spinner label={sendingLabel} />
            <span aria-hidden>{sendingLabel}</span>
          </p>
        </div>
      </section>
    )
  if (folded)
    return (
      <button
        ref={arrow}
        type="button"
        className="ui-form-dock ui-form-dock--folded"
        aria-expanded={false}
        onClick={() => flip(false)}
      >
        <span className="ui-form-dock__title">{title}</span>
        <ChevronUp aria-hidden className="ui-form-dock__arrow" />
      </button>
    )
  return (
    <form className="ui-form-dock" aria-label={title} onSubmit={submit}>
      <IconButton
        ref={arrow}
        type="button"
        icon={ChevronDown}
        size="sm"
        className="ui-form-dock__fold"
        aria-label={title}
        aria-expanded
        onClick={() => flip(true)}
      />
      <div className="ui-form-dock__body">
        <h2 className="ui-form-dock__title">{title}</h2>
        {description && <div className="ui-form-dock__lead">{description}</div>}
        {children}
      </div>
      <div className="ui-form-dock__footer">
        {problem && (
          <p className="ui-form-dock__problem" role="alert">
            {problem}
          </p>
        )}
        <Button type="button" variant="ghost" onClick={onCancel} disabled={busy}>
          {cancelLabel}
        </Button>
        {extra}
        <Button type="submit" variant="primary" loading={busy}>
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}

/**
 * «План» mode's question (#969): the plan is ready — go, change it, or drop it. One press
 * starts the work; «Доработать» opens a field for what to change and the primary becomes
 * «send the remarks». The plan itself is a card in the transcript, so the dock stays a few
 * lines tall on a phone.
 */
export function PlanDock({
  title,
  lead,
  approveLabel,
  reviseLabel,
  declineLabel,
  remarkLabel,
  sendLabel,
  backLabel,
  emptyProblem,
  onApprove,
  onRevise,
  onDecline,
  busy = false,
  sendingLabel,
  problem,
}: {
  /** «План готов» */
  title: string
  lead?: ReactNode
  /** The primary: «Выполнять». */
  approveLabel: string
  /** «Доработать» */
  reviseLabel: string
  /** The quiet one: «Не выполнять». */
  declineLabel: string
  /** Names the field: «Что изменить в плане». */
  remarkLabel: string
  /** The primary while the field is open: «Отправить замечания». */
  sendLabel: string
  backLabel: string
  /** Said when the remarks are sent empty. */
  emptyProblem: string
  onApprove: () => void
  onRevise: (remark: string) => void
  onDecline: () => void
  busy?: boolean
  /** As in `FormDock`. */
  sendingLabel?: string
  problem?: ReactNode
}) {
  const [revising, setRevising] = useState(false)
  const [remark, setRemark] = useState('')
  const [empty, setEmpty] = useState(false)
  if (revising)
    return (
      <FormDock
        title={title}
        submitLabel={sendLabel}
        cancelLabel={backLabel}
        onSubmit={() => (remark.trim() ? onRevise(remark.trim()) : setEmpty(true))}
        onCancel={() => {
          setRevising(false)
          setEmpty(false)
        }}
        busy={busy}
        sendingLabel={sendingLabel}
        problem={empty ? emptyProblem : problem}
      >
        <Field label={remarkLabel}>
          <Textarea
            rows={2}
            autoFocus
            value={remark}
            onChange={(e) => {
              setRemark(e.target.value)
              setEmpty(false)
            }}
          />
        </Field>
      </FormDock>
    )
  return (
    <FormDock
      title={title}
      description={lead}
      submitLabel={approveLabel}
      cancelLabel={declineLabel}
      extra={
        <Button type="button" variant="outline" disabled={busy} onClick={() => setRevising(true)}>
          {reviseLabel}
        </Button>
      }
      onSubmit={onApprove}
      onCancel={onDecline}
      busy={busy}
      sendingLabel={sendingLabel}
      problem={problem}
    />
  )
}

/**
 * A chat that is still loading (#969): the shape of a question and of the start of an answer,
 * in the reading column, announced as busy by `label`.
 */
export function TranscriptSkeleton({ label }: { label: string }) {
  return (
    <SkeletonBlock label={label} className="ui-transcript-skeleton">
      <Skeleton className="ui-transcript-skeleton__ask" />
      <Skeleton className="ui-transcript-skeleton__line ui-transcript-skeleton__line--short" />
      <Skeleton className="ui-transcript-skeleton__line" />
      <Skeleton className="ui-transcript-skeleton__line ui-transcript-skeleton__line--mid" />
    </SkeletonBlock>
  )
}

/**
 * «To the newest message» (#969): a round button centred over the composer's top edge, outside
 * the text. Rendered only while the newest message is out of sight; a dot says something
 * arrived meanwhile.
 */
export function ScrollToEnd({
  visible,
  label,
  fresh = false,
  onClick,
}: {
  visible: boolean
  label: string
  /** New content arrived below. */
  fresh?: boolean
  onClick: () => void
}) {
  if (!visible) return null
  return (
    <button type="button" className="ui-scroll-end" aria-label={label} onClick={onClick}>
      <ArrowDown aria-hidden />
      {fresh && <span className="ui-scroll-end__dot" />}
    </button>
  )
}

/**
 * The chat surface (#969): the transcript scrolls in a centred reading column; the dock — status
 * lines, a question, the queue, the composer — stays at the bottom in the same column, with the
 * «to the newest» button riding over its top edge. On an empty chat the same parts are centred.
 *
 * What the surface itself looks after:
 * - a disclosure the person opens or closes in the transcript (a line of steps, a folded run, a
 *   long message) stays where it was in the window — the list unfolds under it, the page does
 *   not jump; that change is reported as `onOwnChange`, never as growth;
 * - growth that is not the person's doing — the answer being written, a picture that loaded —
 *   is reported as `onGrow(fits)`: `fits` says the newest exchange still stands whole between
 *   the window's top and the dock, so following it to the end hides nothing of it;
 * - a skip link, the first stop of the chat, and two live regions for what a screen reader
 *   should hear: a polite one (`status`) and an urgent one (`alert`).
 */
export function ChatLayout({
  header,
  children,
  dock,
  floating,
  overlay,
  scrollRef,
  onScroll,
  onGrow,
  arriving = false,
  onOwnChange,
  skip,
  status,
  alert,
  label,
  className,
  ...surface
}: {
  /** The title row over the transcript. */
  header?: ReactNode
  /** The transcript: turns. */
  children: ReactNode
  dock: ReactNode
  /** A `ScrollToEnd`. */
  floating?: ReactNode
  /** A `DropOverlay`. */
  overlay?: ReactNode
  scrollRef?: Ref<HTMLDivElement>
  onScroll?: () => void
  /**
   * The transcript grew by itself. `fits` — the newest exchange is no taller than its room, or
   * the chat was opened on it as tall as it is: either way the end may be followed.
   */
  onGrow?: (fits: boolean) => void
  /**
   * What is on screen is not the whole chat yet: a copy kept from before, the rest on its way.
   * What comes meanwhile was written earlier — nobody watched it grow (#1306).
   */
  arriving?: boolean
  /** The person opened or closed something in the transcript; how far the end is now (px). */
  onOwnChange?: (fromEnd: number) => void
  /** «К полю сообщения» — the first Tab stop of the chat. */
  skip?: { label: ReactNode; onSelect: () => void }
  /** Read aloud when it changes, without interrupting: «Ответ готов». */
  status?: string
  /** Read aloud at once: a failure that has just happened. */
  alert?: string
  /** Names the transcript for assistive tech: «Переписка». */
  label: string
  className?: string
} & Pick<
  React.HTMLAttributes<HTMLDivElement>,
  'onDragEnter' | 'onDragOver' | 'onDragLeave' | 'onDrop' | 'onPaste'
>) {
  const scrollEl = useRef<HTMLDivElement | null>(null)
  const dockEl = useRef<HTMLDivElement>(null)
  const logEl = useRef<HTMLDivElement>(null)
  const held = useRef<{ el: Element; top: number; timer: number } | null>(null)
  const grow = useRef(onGrow)
  grow.current = onGrow
  const own = useRef(onOwnChange)
  own.current = onOwnChange
  const setScroll = (el: HTMLDivElement | null) => {
    scrollEl.current = el
    if (typeof scrollRef === 'function') scrollRef(el)
    else if (scrollRef) scrollRef.current = el
  }
  /** The pressed disclosure back to where it was in the window. */
  const keepPlace = () => {
    const hold = held.current
    const scroll = scrollEl.current
    if (!hold || !scroll) return
    if (hold.el.isConnected) {
      const moved = hold.el.getBoundingClientRect().top - hold.top
      if (Math.abs(moved) >= 1) scroll.scrollTop += moved
    }
    own.current?.(scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight)
  }
  const pressed = (e: MouseEvent<HTMLDivElement>) => {
    const el = e.target instanceof Element ? e.target.closest('[aria-expanded]') : null
    if (!el) return
    if (held.current) clearTimeout(held.current.timer)
    held.current = {
      el,
      top: el.getBoundingClientRect().top,
      // What the press unfolds may settle over a few frames (a picture, a highlighted block).
      timer: window.setTimeout(() => (held.current = null), 300),
    }
    requestAnimationFrame(keepPlace)
  }
  useEffect(() => () => clearTimeout(held.current?.timer), [])
  // A part that changes by the person's doing inside itself (a visual's frame, where a click
  // never reaches the page) says so with an event: it is held in place like a pressed disclosure.
  useEffect(() => {
    const log = logEl.current
    if (!log) return
    const own = (e: Event) => {
      const el = e.target instanceof Element ? e.target : null
      if (!el) return
      if (held.current) clearTimeout(held.current.timer)
      held.current = {
        el,
        top: el.getBoundingClientRect().top,
        timer: window.setTimeout(() => (held.current = null), 300),
      }
      requestAnimationFrame(keepPlace)
    }
    log.addEventListener(OWN_CHANGE_EVENT, own)
    return () => log.removeEventListener(OWN_CHANGE_EVENT, own)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `keepPlace` reads only refs
  }, [])
  // What the reader is looking at: the element a third down the window and where it stood.
  // When something above it grows by itself (a picture that loaded), the view keeps it in place —
  // the way a browser anchors a scrolled page, done here because the transcript swaps elements.
  // `at` — how far the view was scrolled then: a scroll since (to the end, #1306) is a move of the
  // view, not of the text, and is never taken back.
  const anchor = useRef<{ el: Element; top: number; at: number } | null>(null)
  const mark = () => {
    const scroll = scrollEl.current
    if (!scroll || typeof document.elementFromPoint !== 'function') return
    const box = scroll.getBoundingClientRect()
    const el = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 3)
    anchor.current =
      el && logEl.current?.contains(el)
        ? { el, top: el.getBoundingClientRect().top, at: scroll.scrollTop }
        : null
  }
  const keepAnchor = () => {
    const scroll = scrollEl.current
    const was = anchor.current
    if (!scroll || !was || !was.el.isConnected) return
    const moved = was.el.getBoundingClientRect().top - was.top + (scroll.scrollTop - was.at)
    if (Math.abs(moved) >= 1) scroll.scrollTop += moved
  }
  // The newest exchange a chat was opened on already taller than its room (#1306): nobody watched
  // it grow, so the view goes to its end and stays there. `undefined` — no exchange measured yet.
  const openedTall = useRef<Element | null | undefined>(undefined)
  const room = () =>
    Math.max(0, (scrollEl.current?.clientHeight ?? 0) - (dockEl.current?.offsetHeight ?? 0) - 44)
  /** The newest exchange as it stands: does its end stay in sight, or was it opened on so tall. */
  const measureNewest = (anew: boolean): boolean => {
    const last = logEl.current?.querySelector<HTMLElement>(':scope > .ui-turn--last')
    const fits = !last || last.offsetHeight <= room() + 1
    if (!last) openedTall.current = undefined
    else if (anew || openedTall.current === undefined) openedTall.current = fits ? null : last
    return fits || last === openedTall.current
  }
  const onItsWay = useRef(arriving)
  // The rest has come, in this commit or before it: from here on the reader watches. Not a layout
  // effect: an answer's text is put into the page by its own effect, which runs before this one.
  useEffect(() => {
    if (onItsWay.current && !arriving) measureNewest(true)
    onItsWay.current = arriving
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `measureNewest` reads only refs
  }, [arriving])
  // How much of the window the newest exchange may fill: the scroller less the dock and the
  // transcript's own padding. `.ui-turn--last` keeps that room, so it can stand at the top.
  useLayoutEffect(() => {
    const scroll = scrollEl.current
    const dockNode = dockEl.current
    const log = logEl.current
    if (!scroll || !dockNode || !log || typeof ResizeObserver === 'undefined') return
    const measure = () => {
      scroll.style.setProperty('--ui-chat-room', `${room()}px`)
      scroll.style.setProperty('--ui-chat-dock', `${dockNode.offsetHeight}px`)
    }
    measure()
    const frame = new ResizeObserver(measure)
    frame.observe(scroll)
    frame.observe(dockNode)
    const content = new ResizeObserver(() => {
      if (held.current) {
        keepPlace()
        return mark()
      }
      keepAnchor()
      grow.current?.(measureNewest(onItsWay.current))
      mark()
    })
    content.observe(log)
    return () => {
      frame.disconnect()
      content.disconnect()
    }
  }, [])
  return (
    <div className={cx('ui-chat', className)} {...surface}>
      {skip && (
        <a
          className="ui-skip"
          href="#"
          onClick={(e) => {
            e.preventDefault()
            skip.onSelect()
          }}
        >
          {skip.label}
        </a>
      )}
      {header}
      <div
        ref={setScroll}
        className="ui-chat__scroll"
        onScroll={() => {
          mark()
          onScroll?.()
        }}
      >
        <div
          ref={logEl}
          className="ui-chat__column ui-chat__transcript"
          role="log"
          aria-label={label}
          aria-live="off"
          tabIndex={-1}
          onClickCapture={pressed}
        >
          {children}
        </div>
        <div className="ui-chat__float">{floating}</div>
        <div ref={dockEl} className="ui-chat__dock">
          <div className="ui-chat__column">{dock}</div>
        </div>
      </div>
      <p className="ui-sr-only" role="status" aria-live="polite">
        {status}
      </p>
      <p className="ui-sr-only" role="alert">
        {alert}
      </p>
      {overlay}
    </div>
  )
}

/** One exchange: the person's message and everything the agent did in answer. */
export function Turn({
  children,
  last = false,
  id,
  ref,
}: {
  children: ReactNode
  /** The newest exchange: it keeps room under itself so it can stand at the window's top. */
  last?: boolean
  /** An address to scroll to (a search hit opens its message). */
  id?: string
  ref?: Ref<HTMLElement>
}) {
  return (
    <section ref={ref} id={id} className={cx('ui-turn', last && 'ui-turn--last')}>
      {children}
    </section>
  )
}

/** The title row of a chat on a wide window: the name, and the chat's own actions at the end. */
export function ChatHeader({
  title,
  leading,
  actions,
}: {
  /** The chat's name: an `h1`, or an `InlineInput` while renaming. */
  title: ReactNode
  /** Before the title: a project chip. */
  leading?: ReactNode
  actions?: ReactNode
}) {
  return (
    <header className="ui-chat-header">
      {leading}
      <div className="ui-chat-header__title">{title}</div>
      {actions && <div className="ui-chat-header__actions">{actions}</div>}
    </header>
  )
}
