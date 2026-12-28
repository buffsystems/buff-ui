// The transcript's scroll rule (`shared/follow.ts`) wired to a scroller (#969, #972): one hook
// for every client that shows a chat in `ChatLayout` — the web client and the desktop window.
import { useCallback, useLayoutEffect, useReducer, useRef, type RefObject } from 'react'
import { follow, FOLLOWING, type Follow, type FollowEvent } from '../../shared/follow.ts'

export interface TranscriptFollow {
  /** Whether the end is out of sight, and whether something arrived below meanwhile. */
  view: Follow
  /** `ChatLayout`'s `scrollRef`. */
  scroller: RefObject<HTMLDivElement | null>
  /** Tell the rule what happened: `sent` when the person sends, `toEnd` on the button. */
  act: (event: FollowEvent) => void
  /** `ChatLayout`'s `onScroll`, `onGrow`, `onOwnChange`. */
  onScroll: () => void
  onGrow: (fits: boolean) => void
  onOwnChange: (fromEnd: number) => void
}

/**
 * `chat` — which chat the view shows, for a client that shows one after another in the same view:
 * each opens at its end, wherever the reader stood in the one before (#1306).
 */
export function useTranscriptFollow(chat?: string): TranscriptFollow {
  const [view, moved] = useReducer(
    (state: Follow, event: FollowEvent) => follow(state, event).state,
    FOLLOWING,
  )
  const scroller = useRef<HTMLDivElement | null>(null)
  const following = useRef(view)
  following.current = view
  const toEnd = useCallback((smooth: boolean) => {
    const el = scroller.current
    if (!el) return
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    el.scrollTo({ top: el.scrollHeight, behavior: smooth && !calm ? 'smooth' : 'auto' })
  }, [])
  const act = useCallback(
    (event: FollowEvent) => {
      const { move } = follow(following.current, event)
      moved(event)
      if (move) requestAnimationFrame(() => toEnd(move === 'toEndSmooth'))
    },
    [toEnd],
  )
  const shown = useRef(chat)
  useLayoutEffect(() => {
    if (shown.current === chat) return
    shown.current = chat
    act({ type: 'opened' })
  }, [chat, act])
  const onScroll = useCallback(() => {
    const el = scroller.current
    if (!el) return
    act({
      type: 'scrolled',
      top: el.scrollTop,
      fromEnd: el.scrollHeight - el.scrollTop - el.clientHeight,
    })
  }, [act])
  const onGrow = useCallback((fits: boolean) => act({ type: 'grew', fits }), [act])
  const onOwnChange = useCallback((fromEnd: number) => act({ type: 'own', fromEnd }), [act])
  return { view, scroller, act, onScroll, onGrow, onOwnChange }
}
