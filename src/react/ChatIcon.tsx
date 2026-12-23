/** @jsxRuntime automatic */
import { useSyncExternalStore } from 'react'
import { CircleHelp, Clock, TriangleAlert, type LucideIcon } from 'lucide-react'
import type { ChatIcon, ChatState } from '../shared/sidebar/menu.ts'
import { cx } from './cx.ts'

// The whole Lucide set weighs as much as an app: it comes once the first chosen icon is drawn or
// the picker opens, and every glyph on the page waits for the same load.
let all: Record<string, LucideIcon> | undefined
let asked = false
const waiting = new Set<() => void>()
const follow = (changed: () => void) => {
  waiting.add(changed)
  if (!asked) {
    asked = true
    import('./lucide-all.ts').then(
      (m) => {
        all = m.icons
        for (const tell of waiting) tell()
      },
      // No network: the next glyph drawn asks again.
      () => (asked = false),
    )
  }
  return () => void waiting.delete(changed)
}

/** Every Lucide icon by its name; undefined while the set is on its way. */
export const useAllLucide = (): Record<string, LucideIcon> | undefined =>
  useSyncExternalStore(
    follow,
    () => all,
    () => undefined,
  )

function LucideGlyph({ name, color }: { name: string; color: string }) {
  const Glyph = useAllLucide()?.[name]
  const style = { color: `var(--avatar-${color})` }
  // A set older than the one the icon was picked from: the colour still tells the chat apart.
  if (!Glyph) return <span aria-hidden className="ui-chat-icon__dot" style={style} />
  return <Glyph aria-hidden style={style} />
}

/** The icon itself, without a state: the picker's and the filter's buttons, a chat's heading. */
export function ChatIconGlyph({ icon, className }: { icon: ChatIcon; className?: string }) {
  if (icon.type === 'none') return null
  return (
    <span className={cx('ui-chat-icon', className)} aria-hidden>
      {icon.type === 'emoji' ? (
        <span className="ui-chat-icon__emoji">{icon.emoji}</span>
      ) : (
        <LucideGlyph name={icon.name} color={icon.color} />
      )}
    </span>
  )
}

/** What the corner says of a chat that does not just rest. */
function StateBadge({ state, unread = 0 }: { state: ChatState; unread?: number }) {
  if (state === 'done') return null
  return (
    <span
      className={cx(
        'ui-chat-icon__badge',
        `ui-chat-icon__badge--${state}`,
        state === 'unread' && unread > 0 && 'ui-chat-icon__badge--count',
      )}
    >
      {state === 'waiting' && <CircleHelp />}
      {state === 'error' && <TriangleAlert />}
      {state === 'background' && <Clock />}
      {state === 'unread' && unread > 0 && (unread > 99 ? '99+' : unread)}
    </span>
  )
}

/**
 * A chat's own icon in a list (#1241): always in sight, the chat's state a small mark on its
 * corner. For the eye: the row says the state aloud beside its link.
 */
export function ChatIconMark({
  icon,
  state = 'done',
  unread,
}: {
  icon: Exclude<ChatIcon, { type: 'none' }>
  state?: ChatState
  unread?: number
}) {
  return (
    <span className="ui-chat-icon-mark" aria-hidden>
      <ChatIconGlyph icon={icon} />
      <StateBadge state={state} unread={unread} />
    </span>
  )
}
