/** @jsxRuntime automatic */
import { Check, CircleHelp, Clock, TriangleAlert } from 'lucide-react'
import type { ChatState } from '../shared/sidebar/menu.ts'
import { cx } from './cx.ts'
import { WorkingMark } from './WorkingMark.tsx'

/**
 * A chat's state as the icon before its name (#1066), the same in every list of every client:
 * the breathing brain while the agent works, a question while it waits for the person, a
 * clock while it waits for its own background task (#1215), a dot for an answer not yet seen, a check for one that was, a warning where the turn failed.
 */
export function ChatStateIcon({
  state,
  label,
}: {
  state: ChatState
  /** Said aloud where the icon alone tells the state; absent — the words beside it say it. */
  label?: string
}) {
  const named = label
    ? ({ role: 'img', 'aria-label': label } as const)
    : ({ 'aria-hidden': true } as const)
  const className = cx('ui-chat-state', `ui-chat-state--${state}`)
  switch (state) {
    case 'running':
      return <WorkingMark {...(label ? { label } : {})} className={className} />
    case 'waiting':
      return <CircleHelp {...named} className={className} />
    case 'background':
      return <Clock {...named} className={className} />
    case 'unread':
      return <span {...named} className={cx(className, 'ui-chat-state__dot')} />
    case 'error':
      return <TriangleAlert {...named} className={className} />
    case 'done':
      return <Check {...named} className={className} />
  }
}
