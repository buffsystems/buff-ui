// The drawer by a swipe (#1010), as in ChatGPT and Claude: a horizontal swipe to the right
// anywhere on a screen with the menu opens it, to the left over the open drawer closes it.
// A list that scrolls sideways (the chips over the box) takes its own swipe first; the system's
// «back» from the very edge is the system's.
import { useRef } from 'react'
import { PanResponder, type GestureResponderHandlers } from 'react-native'

/** How far a finger goes before a swipe counts. */
export const SWIPE_MIN = 60
/**
 * How far a finger goes before the swipe takes the touch from what is under it (#1218). A thumb
 * rolls up to some 20 points while it presses: taken sooner, the press of a button was lost.
 */
export const SWIPE_START = 32
/** Left this close to the screen's edge, the touch is the system's «back» (iOS). */
export const EDGE = 20

export interface Move {
  /** Where the touch began, from the left edge. */
  x0: number
  dx: number
  dy: number
}

/** The swipe has begun: clearly sideways, in the given direction, not from the very edge. */
export function swipeStarts(m: Move, to: 'right' | 'left'): boolean {
  const sideways = Math.abs(m.dx) > SWIPE_START && Math.abs(m.dx) > Math.abs(m.dy) * 2
  const way = to === 'right' ? m.dx > 0 : m.dx < 0
  return sideways && way && m.x0 > EDGE
}

/** The finger let go: far enough to open (or close). */
export function swipeDone(m: Move, to: 'right' | 'left'): boolean {
  return (to === 'right' ? m.dx : -m.dx) >= SWIPE_MIN && Math.abs(m.dx) > Math.abs(m.dy)
}

/**
 * The move as the responder hands it. Before the grant its `x0` is still 0 (seen live on
 * Android): where the touch began is where it is now, less how far it went.
 */
export const moveOf = (g: { moveX: number; dx: number; dy: number }): Move => ({
  x0: g.moveX - g.dx,
  dx: g.dx,
  dy: g.dy,
})

/** Handlers for the view the swipe is made over; nothing without a handler. */
export function useDrawerSwipe(
  to: 'right' | 'left',
  onSwipe: (() => void) | undefined,
): GestureResponderHandlers | Record<string, never> {
  const live = useRef(onSwipe)
  live.current = onSwipe
  const responder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) => !!live.current && swipeStarts(moveOf(g), to),
      onPanResponderRelease: (_e, g) => {
        if (swipeDone(moveOf(g), to)) live.current?.()
      },
      onPanResponderTerminationRequest: () => true,
    }),
  ).current
  return onSwipe ? responder.panHandlers : {}
}
