import { createContext, useCallback, useEffect, useRef, useState } from 'react'
import type { GestureResponderEvent } from 'react-native'
import { useHost } from './theme.tsx'

/** How often a held list asks whether the text in it is still selected. */
const ASK_MS = 400
/** A press that selected nothing for this long selects nothing at all. */
const PRESS_MS = 1000
/** A touch shorter than this that did not move is a tap: it puts the selection away. */
const TAP_MS = 300
const MOVED = 10

/** «The selected words were copied»: the reader is done with them. Told by the text itself. */
export const SelectionCopied = createContext<() => void>(() => undefined)

/**
 * A live list that stands still while the reader selects text in it (#1303): from the moment a
 * finger is on it and for as long as something is selected. New text under the finger would drop
 * the press, and the list following its end would carry the chosen words away. What came meanwhile
 * is shown at once when the selection is gone or copied, or when the reader asks (`release`).
 * Without the host's `selection` the list is as it comes.
 */
export function useStill<T>(now: T) {
  const { selection } = useHost()
  const native = useRef(selection)
  native.current = selection
  const [, redraw] = useState(0)
  const latest = useRef(now)
  latest.current = now
  const shown = useRef(now)
  const held = useRef(false)
  const selected = useRef(false)
  const press = useRef<{ at: number; x: number; y: number } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  if (!held.current) shown.current = now
  useEffect(() => () => clearTimeout(timer.current), [])

  const release = useCallback(() => {
    clearTimeout(timer.current)
    held.current = false
    // Left where it was, out of sight, it would hold the list at the next press on anything.
    if (selected.current) void native.current?.clear().catch(() => undefined)
    selected.current = false
    press.current = null
    if (shown.current !== latest.current) redraw((n) => n + 1)
  }, [])
  const askIn = (ms: number) => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => void ask(), ms)
  }
  const ask = async (): Promise<void> => {
    const on = await selection!.active().catch(() => false)
    if (!held.current) return
    selected.current = on
    const pressing = press.current !== null && Date.now() - press.current.at < PRESS_MS
    if (on || pressing) askIn(ASK_MS)
    else release()
  }
  const touch = selection && {
    onTouchStart: (e: GestureResponderEvent) => {
      const { pageX, pageY } = e.nativeEvent
      press.current = { at: Date.now(), x: pageX, y: pageY }
      held.current = true
      askIn(PRESS_MS)
    },
    onTouchEnd: (e: GestureResponderEvent) => {
      const from = press.current
      press.current = null
      if (!from || !held.current) return
      const { pageX, pageY } = e.nativeEvent
      const tap =
        Date.now() - from.at < TAP_MS &&
        Math.abs(pageX - from.x) < MOVED &&
        Math.abs(pageY - from.y) < MOVED
      if (tap && selected.current) release()
      else void ask()
    },
    // The scroller took the touch, or the system did: only what is selected holds the list.
    onTouchCancel: () => {
      press.current = null
      if (held.current) void ask()
    },
  }
  return {
    shown: shown.current,
    /** Something is selected and newer content waits for it. */
    behind: held.current && selected.current && shown.current !== now,
    touch: touch || {},
    release,
  }
}
