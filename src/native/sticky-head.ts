import { useEffect, useRef, useState, type ComponentRef } from 'react'
import type { LayoutChangeEvent, View } from 'react-native'
import { useStickyScroll } from './sticky-scroll.ts'

type Host = ComponentRef<typeof View>

/** How far a finger may stray from a pressed head: React Native's own reach. */
const REACH = 30

/**
 * Where the head of something opened in the chat stands while the chat scrolls through it — a
 * helper's result (#1057), a turn's steps (#1216): at its own top, then at the top of the view,
 * then held at its bottom edge. Folded from there, the view goes back to the head.
 */
export function useStickyHead(open: boolean) {
  const frame = useStickyScroll()
  const card = useRef<Host>(null)
  const [box, setBox] = useState<{ top: number; height: number; head: number } | null>(null)
  const head = useRef(0)
  const measure = () => {
    const content = frame?.content() as Parameters<Host['measureLayout']>[0] | undefined
    const node = card.current
    // A renderer without layout (tests) leaves the head where it is.
    if (!open || !content || typeof node?.measureLayout !== 'function') return
    node.measureLayout(
      content,
      (_x: number, top: number, _w: number, height: number) =>
        setBox({ top, height, head: head.current }),
      () => undefined,
    )
  }
  // The card's place in the chat moves whenever the content above it changes size.
  const latest = useRef(measure)
  latest.current = measure
  useEffect(() => {
    latest.current()
    return open ? frame?.onLaidOut(() => latest.current()) : undefined
  }, [open, frame])
  const range = box && open ? Math.max(0, box.height - box.head) : 0
  const shift =
    frame && box && range > 0
      ? frame.y.interpolate({
          inputRange: [box.top, box.top + range],
          outputRange: [0, range],
          extrapolate: 'clamp',
        })
      : 0
  return {
    card,
    shift,
    onCard: () => measure(),
    onHead: (e: LayoutChangeEvent) => {
      const { height } = e.nativeEvent.layout
      if (height === head.current) return
      head.current = height
      measure()
    },
    /** Call before folding: a head read from the middle of its card stays in sight. */
    onFold: () => {
      if (box) frame?.fold(box.top)
    },
    // The native side moves the head, the press is checked against the place it was laid out at:
    // a finger that stirs on a pinned head must still count as on it.
    retention: { top: REACH, left: REACH, right: REACH, bottom: range + REACH },
  }
}
