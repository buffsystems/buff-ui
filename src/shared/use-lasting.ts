import { useEffect, useRef, useState } from 'react'

/** A wait shorter than this is not said: an answer of a near machine would only blink. */
export const SAY_AFTER_MS = 500
/** What was said stands at least this long, to be read as a state and not as a blink. */
export const SAID_FOR_MS = 600

/** `on`, told only once it lasts for `after`, and then for no less than `hold` (#1242). */
export function useLasting(on: boolean, after = SAY_AFTER_MS, hold = SAID_FOR_MS): boolean {
  const [shown, setShown] = useState(false)
  const since = useRef(0)
  useEffect(() => {
    if (on === shown) return
    const wait = on ? after : Math.max(0, hold - (Date.now() - since.current))
    const timer = setTimeout(() => {
      if (on) since.current = Date.now()
      setShown(on)
    }, wait)
    return () => clearTimeout(timer)
  }, [on, shown, after, hold])
  return shown
}
