import { Platform } from 'react-native'

/*
  A small menu closes when a press lands anywhere else (#1089) — the message field, another
  control, the screen above — and that press still does its own job. A menu drawn inside the
  composer sees no press outside itself, so the root sees them all: every press starts there last
  (touches bubble from the view pressed up to the root), and a menu's own view notes the press
  first. Deterministic, no timers. One menu is open at a time: the one opened last.
*/

let close: (() => void) | null = null
let inside = false

/** A menu opened: a press outside closes it; one open before it closes now. */
export function holdOpen(onClose: () => void): () => void {
  if (close !== onClose) close?.()
  close = onClose
  return () => {
    if (close === onClose) close = null
  }
}

/** A press began inside the open menu or its button: it stays to them. */
export function noteInside(): void {
  inside = true
}

/** A press began somewhere in the app: outside the open menu, it closes it. */
export function notePressStart(): void {
  if (inside) inside = false
  else if (close) {
    const shut = close
    close = null
    shut()
  }
}

/** Where a press starts: a touch on a phone, a pointer in a browser (Storybook, tests). */
export function onPressStart(handler: () => void): {
  onTouchStart?: () => void
  onPointerDown?: () => void
} {
  return Platform.OS === 'web' ? { onPointerDown: handler } : { onTouchStart: handler }
}
