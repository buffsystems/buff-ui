import { createContext, useContext } from 'react'
import type { Animated } from 'react-native'

/**
 * The scroller a card's head sticks in (#1057): where the content is scrolled to, the content's
 * own view (a card is measured against it) and a counter that moves whenever the content changed
 * size — the card's place in it may have moved.
 */
export interface StickyFrame {
  y: Animated.Value
  content: () => unknown
  laidOut: number
}

export const StickyScroll = createContext<StickyFrame | null>(null)
export const useStickyScroll = (): StickyFrame | null => useContext(StickyScroll)
