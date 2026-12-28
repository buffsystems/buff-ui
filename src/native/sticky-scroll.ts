import { createContext, useContext } from 'react'
import type { Animated } from 'react-native'

/**
 * The scroller a card's head sticks in (#1057): where the content is scrolled to, the content's
 * own view (a card is measured against it) and the word that the content changed size — the card's
 * place in it may have moved. The frame itself never changes: only an opened card listens (#1303).
 */
export interface StickyFrame {
  y: Animated.Value
  content: () => unknown
  onLaidOut: (hear: () => void) => () => void
  /** A card whose top is at `top` is being folded: the view goes back to it if it is above. */
  fold: (top: number) => void
}

export const StickyScroll = createContext<StickyFrame | null>(null)
export const useStickyScroll = (): StickyFrame | null => useContext(StickyScroll)
