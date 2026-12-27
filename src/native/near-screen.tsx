/** @jsxRuntime automatic */
// What of a chat is near the screen (#1295). The phone draws every loaded message at once, so a
// picture asks for its preview not when it is drawn but when the reader is about to see it: on the
// screen or within one screen of it. Seen once, it stays «near». A picture that turns out taller or
// lower than the place held for it above the view moves the text under it: the list is moved back.
import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type RefObject,
} from 'react'
import { View, type LayoutChangeEvent } from 'react-native'

type Host = ComponentRef<typeof View>
type HostRef = RefObject<Host | null>

/** The part of the content the reader sees; null — the list is not laid out yet. */
export interface ShownPart {
  top: number
  bottom: number
}

export interface NearArea {
  /** Calls `near` once, when the node comes near the screen; the result stops waiting. */
  watch(node: HostRef, near: () => void): () => void
  /** A picture is about to take its own height: that is no news from the agent. */
  settling(): void
  /** The node inside `row` has just become taller (or lower) by so much. */
  resized(node: HostRef, row: HostRef | null, by: number): void
}

const NearScreen = createContext<NearArea | null>(null)
const NearRow = createContext<HostRef | null>(null)

/** How often a new place is looked at while the list scrolls: every quarter of the screen. */
const LOOK_STEP = 1 / 4
/**
 * A list being laid out passes many heights, and its end passes many pictures: they are looked at
 * when it has kept one height for so long.
 */
const LOOK_AFTER_MS = 200

export function useNearArea(ports: {
  /** The list's inner view, which places are measured from. */
  content: () => unknown
  shown: () => ShownPart | null
  scrollBy: (y: number) => void
  settling: () => void
}) {
  const live = useRef(ports)
  live.current = ports
  const waiting = useRef(new Map<HostRef, () => void>())
  const lookedAt = useRef<number | null>(null)
  const flying = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const actions = useMemo(() => {
    /** `none` — a renderer that cannot measure. */
    const place = (node: HostRef, at: (y: number, height: number) => void, none: () => void) => {
      const content = live.current.content() as Parameters<Host['measureLayout']>[0] | undefined
      if (!node.current) return
      if (!content || typeof node.current.measureLayout !== 'function') return none()
      node.current.measureLayout(content, (_x, y, _w, height) => at(y, height), none)
    }
    const look = () => {
      const shown = live.current.shown()
      if (!shown || waiting.current.size === 0) return
      lookedAt.current = shown.top
      const screen = shown.bottom - shown.top
      for (const node of [...waiting.current.keys()]) {
        // Better a preview too many than a place that stays empty.
        const come = () => {
          const near = waiting.current.get(node)
          waiting.current.delete(node)
          near?.()
        }
        place(
          node,
          (y, height) => {
            if (height > 0 && y < shown.bottom + screen && y + height > shown.top - screen) come()
          },
          come,
        )
      }
    }
    const settled = () => {
      clearTimeout(timer.current)
      timer.current = setTimeout(look, LOOK_AFTER_MS)
    }
    const area: NearArea = {
      watch(node, near) {
        waiting.current.set(node, near)
        settled()
        return () => void waiting.current.delete(node)
      },
      settling: () => live.current.settling(),
      resized(node, row, by) {
        const shown = live.current.shown()
        // A list in flight is moving anyway: moved by hand, it would stop.
        if (!shown || !row || by === 0 || flying.current) return
        const above = (y: number, height: number) => y + height - by <= shown.top
        place(
          node,
          (y, height) => {
            if (!above(y, height)) return
            // A row wholly above the view is made up for by the list itself.
            place(
              row,
              (rowY, rowHeight) => {
                if (!above(rowY, rowHeight)) live.current.scrollBy(by)
              },
              () => undefined,
            )
          },
          () => undefined,
        )
      },
    }
    return {
      area,
      /** The list has a new height or a new window. */
      onLaidOut: settled,
      onScroll: () => {
        const shown = live.current.shown()
        // While it is being laid out the list is scrolled by itself, not by the reader.
        if (!shown || lookedAt.current === null) return
        const step = (shown.bottom - shown.top) * LOOK_STEP
        if (Math.abs(shown.top - lookedAt.current) >= step) look()
      },
      onFly: (on: boolean) => {
        flying.current = on
        if (!on) look()
      },
    }
  }, [])
  useEffect(() => () => clearTimeout(timer.current), [])
  return actions
}

/** The list whose pictures wait for the reader. Outside of one everything is near at once. */
export const NearScreenProvider = NearScreen.Provider

/** One row of the list. */
export function NearRowView({
  onLayout,
  children,
}: {
  onLayout?: (e: LayoutChangeEvent) => void
  children: ReactNode
}) {
  const row = useRef<Host>(null)
  return (
    <View ref={row} {...(onLayout ? { onLayout } : {})}>
      <NearRow.Provider value={row}>{children}</NearRow.Provider>
    </View>
  )
}

/** Whether the node has come near the screen. */
export function useNear(node: HostRef): boolean {
  const area = useContext(NearScreen)
  const [come, setCome] = useState(false)
  const near = come || !area
  useEffect(() => (near ? undefined : area.watch(node, () => setCome(true))), [near, area, node])
  return near
}

/** Tells the list that the content is about to change its height with `shape`, by itself. */
export function useSettling(shape: unknown): void {
  const area = useContext(NearScreen)
  // Before the layout: the list must know by the time it is told its new height.
  useLayoutEffect(() => area?.settling(), [area, shape])
}

/** Tells the list that the node's height changed at the same width. */
export function useKeptPlace(node: HostRef): (e: LayoutChangeEvent) => void {
  const area = useContext(NearScreen)
  const row = useContext(NearRow)
  const was = useRef<{ width: number; height: number } | null>(null)
  return (e) => {
    const { width, height } = e.nativeEvent.layout
    if (was.current && was.current.width === width)
      area?.resized(node, row, height - was.current.height)
    was.current = { width, height }
  }
}
