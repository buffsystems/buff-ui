import { createContext, useContext, useRef, useState, type ComponentRef } from 'react'
import type {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
} from 'react-native'
import { follow, FOLLOWING, type Follow, type FollowEvent } from '../shared/follow.ts'

/** How many growths a returning scroller is given to reach the reader's place (#896). */
const RETURN_TRIES = 30
/** How long after the person opened or closed something a change of height is still theirs. */
const OWN_MS = 600
/** How many changes of the content's height a place in the list is asked for again. */
const PLACE_TRIES = 4
const PLACE_AGAIN_MS = [60, 300, 800]
/** How long after that the list's own settling is not taken for new content. */
const SETTLE_MS = 2000

/**
 * «The person is about to open or close something in the list»: the list must stay where it is
 * while its height changes (R2-06). Called by what folds — a turn's steps, a group, a block.
 */
export const OwnChange = createContext<() => void>(() => undefined)
export const useOwnChange = (): (() => void) => useContext(OwnChange)

/**
 * A live chat's scroller (#703), on the transcript's shared scroll rule (`shared/follow.ts`): it
 * opens at the latest message and keeps up with what arrives while the reader is at the end; a
 * reader who scrolled up stays put until they come back (or press «to the latest») — also across
 * the scroller leaving the screen and returning (#896). The person's own send takes the view to
 * the end and follows the answer for one window's height: a long answer is read from its top
 * (R2-09). What the person opens or closes moves nothing (R2-06).
 *
 * `end` — the list's last item, a new object when it says something new: a list that grew while
 * its end stayed the same (rows built above, an earlier page) has nothing new below (#1303).
 */
export function useFollowEnd(start: 'end' | 'top' = 'end', end?: unknown) {
  const ref = useRef<ComponentRef<typeof ScrollView>>(null)
  const state = useRef<Follow>(
    start === 'end' ? FOLLOWING : { ...FOLLOWING, following: false, away: true },
  )
  const [shown, setShown] = useState({ away: start !== 'end', fresh: false })
  // #896: the scroller may leave the screen and come back as a new one (the timeline gives way to
  // a file's view). `placed` is the scroller the reader's place was last set on; `offset` — where
  // the reader was, `viewport` — how tall the scroller is. A new scroller starts short and at its
  // top and grows as its rows are drawn: until it is tall enough to hold the reader's place
  // (`returning`), its own events are not the reader — a short list always reads as «at the end».
  const placed = useRef<unknown>(null)
  const offset = useRef(0)
  const viewport = useRef(0)
  const height = useRef(0)
  const returning = useRef(0)
  /** The content's height when the person sent: the answer is followed for a window from there. */
  const sentAt = useRef<number | null>(null)
  const ownAt = useRef(0)
  /** A place the view was put at, asked for again while the list is still being laid out. */
  const place = useRef<{ y: number; tries: number } | null>(null)
  const settlingUntil = useRef(0)
  /** The content without its tail line, and that line's height, as last laid out. */
  const body = useRef(0)
  const tail = useRef(0)
  /** The reader's finger moved the list since the screen last moved it itself. */
  const byHand = useRef(false)

  const endNow = useRef(end)
  endNow.current = end
  /** The list's end when the reader was last at it, or was put at a place. */
  const endSeen = useRef(end)

  const apply = (event: FollowEvent) => {
    const next = follow(state.current, event)
    state.current = next.state
    if (next.state.following || event.type === 'placed') endSeen.current = endNow.current
    setShown((was) =>
      was.away === next.state.away && was.fresh === next.state.fresh
        ? was
        : { away: next.state.away, fresh: next.state.fresh },
    )
    // Growth is followed without animation: the answer arrives many times a second.
    if (next.move) ref.current?.scrollToEnd({ animated: next.move === 'toEndSmooth' })
  }

  /** `under` — the height of a line under the messages that is no message itself (#1242). */
  const onContentSizeChange = (_width?: number, tall?: number, under = 0) => {
    const onlyTail =
      tall !== undefined && under !== tail.current && Math.abs(tall - under - body.current) <= 2
    tail.current = under
    if (tall !== undefined) body.current = tall - under
    if (
      placed.current !== null &&
      placed.current !== ref.current &&
      !state.current.following &&
      offset.current > 0
    )
      returning.current = RETURN_TRIES
    placed.current = ref.current
    if (tall !== undefined) height.current = tall
    if (place.current && !byHand.current) {
      ref.current?.scrollTo({ y: place.current.y, animated: false })
      // The place is kept (for the moment-later asks) until the tries run out.
      place.current = { ...place.current, tries: place.current.tries - 1 }
      if (place.current.tries > 0) return
      place.current = null
      return
    }
    if (returning.current && !state.current.following) {
      ref.current?.scrollTo({ y: offset.current, animated: false })
      // Tall enough for the place (or the height is not told) — the reader is back; a list that
      // never grows that tall stops waiting after a few tries.
      const enough = tall === undefined || tall >= offset.current + viewport.current
      returning.current = enough ? 0 : returning.current - 1
      return
    }
    // The line came or went: a reader at the end stays there, one further up is told nothing.
    if (onlyTail) {
      if (state.current.following) ref.current?.scrollToEnd({ animated: false })
      return
    }
    if (Date.now() - ownAt.current < OWN_MS) {
      ownAt.current = 0
      // A list that has not been scrolled yet has told no scroll position: the window's height
      // comes from its layout. Content shorter than the window is all in sight — at its end.
      const fromEnd =
        tall === undefined || !viewport.current
          ? 0
          : Math.max(0, tall - (offset.current + viewport.current))
      return apply({ type: 'own', fromEnd })
    }
    // Asked again, the old turn leaves the list before the new one comes: the place the send
    // is counted from moves up with the list's end, or the view would stop inside the answer.
    if (sentAt.current !== null && tall !== undefined && tall < sentAt.current)
      sentAt.current = tall
    // The list settling after the view was put at a place is not «something new below».
    if (!state.current.following && Date.now() < settlingUntil.current) return
    if (!state.current.following && end !== undefined && endNow.current === endSeen.current) return
    const fits =
      sentAt.current === null || tall === undefined || !viewport.current
        ? undefined
        : tall - sentAt.current <= viewport.current
    if (fits === false) {
      // The answer outgrew the window (often in one piece): the view stops at the sent message,
      // which goes to the window's top — the answer is read from its start (R2-09).
      if (state.current.following && sentAt.current !== null) {
        byHand.current = false
        ref.current?.scrollTo({ y: Math.max(0, sentAt.current - 8), animated: true })
      }
      sentAt.current = null
    }
    apply({ type: 'grew', ...(fits === undefined ? {} : { fits }) })
  }

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if ((placed.current !== null && placed.current !== ref.current) || returning.current) return
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent
    offset.current = contentOffset.y
    viewport.current = layoutMeasurement.height
    height.current = contentSize.height
    apply({
      type: 'scrolled',
      auto: !byHand.current,
      top: contentOffset.y,
      fromEnd: contentSize.height - (contentOffset.y + layoutMeasurement.height),
    })
  }

  /** The scroller's own height: known before the first scroll, and when the keyboard changes it. */
  const onLayout = (e: LayoutChangeEvent) => {
    const { height: now } = e.nativeEvent.layout
    // A hidden scroller (the chat behind an opened file) has no height: not «the window got
    // lower», and nothing to scroll in (C2-12).
    if (now === 0) return
    const shrank = viewport.current > 0 && now < viewport.current
    viewport.current = now
    // The window got lower (the keyboard, the queue's strip over the composer) while the reader
    // was at the end: the end stays in sight — else the newest line slips under the edge.
    if (shrank && state.current.following) ref.current?.scrollToEnd({ animated: false })
  }

  /** The reader took the list in hand: what follows is theirs. */
  const onScrollBeginDrag = () => {
    byHand.current = true
    place.current = null
  }
  const toEnd = () => {
    sentAt.current = null
    place.current = null
    apply({ type: 'toEnd' })
  }
  /** The view goes to a place inside the transcript (a found message) and stays there. */
  const goTo = (y: number) => {
    sentAt.current = null
    byHand.current = false
    // The list is still being laid out when the place is first known: on Android a scroll
    // asked for then is dropped. It is asked again as the content's height settles.
    const at = Math.max(0, y - 8)
    settlingUntil.current = Date.now() + SETTLE_MS
    place.current = { y: at, tries: PLACE_TRIES }
    ref.current?.scrollTo({ y: at, animated: false })
    // …and once more a moment later: a list whose height no longer changes tells nothing.
    for (const ms of PLACE_AGAIN_MS)
      setTimeout(() => {
        if (!byHand.current && place.current?.y === at)
          ref.current?.scrollTo({ y: at, animated: false })
      }, ms)
    // After that the place is the reader's: what arrives later moves nothing.
    setTimeout(
      () => {
        if (place.current?.y === at) place.current = null
      },
      PLACE_AGAIN_MS[PLACE_AGAIN_MS.length - 1]! + 100,
    )
    apply({ type: 'placed' })
  }
  /**
   * The list is changing for a reason that is not an answer arriving — an earlier page landing
   * above (C3-06): for a moment its growth is not «something new below».
   */
  const settle = (ms = SETTLE_MS) => {
    settlingUntil.current = Math.max(settlingUntil.current, Date.now() + ms)
  }
  /** The person sent a message: the view goes to it and follows the answer's start. */
  const sent = () => {
    place.current = null
    sentAt.current = height.current
    apply({ type: 'sent' })
  }
  /** The person is opening or closing something: the next change of height moves nothing. */
  const own = () => {
    ownAt.current = Date.now()
  }
  /**
   * The person folds something they read from the middle (#1216): its head was held at the view's
   * top, its place is above. The view goes to that place before the content gets shorter.
   */
  const fold = (top: number) => {
    own()
    if (offset.current <= top) return
    place.current = null
    offset.current = top
    ref.current?.scrollTo({ y: top, animated: false })
  }
  /** The part of the content the reader sees — or is being taken to; null — not laid out yet. */
  const inView = (): { top: number; bottom: number } | null => {
    if (!viewport.current || !height.current) return null
    const top =
      place.current?.y ??
      (state.current.following ? Math.max(0, height.current - viewport.current) : offset.current)
    return { top, bottom: top + viewport.current }
  }
  /** The content above the view changed its height by so much: what is read stays where it is. */
  const shift = (by: number) => {
    if (state.current.following || place.current || returning.current) return
    offset.current = Math.max(0, offset.current + by)
    ref.current?.scrollTo({ y: offset.current, animated: false })
  }
  return {
    ref,
    inView,
    shift,
    atEnd: !shown.away,
    fresh: shown.fresh,
    onScroll,
    onScrollBeginDrag,
    onContentSizeChange,
    onLayout,
    toEnd,
    goTo,
    /** The reader has moved the list themselves since the screen last moved it. */
    inHand: () => byHand.current,
    settle,
    sent,
    own,
    fold,
  }
}
