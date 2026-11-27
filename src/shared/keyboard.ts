// The on-screen keyboard's share of the window (#969). Pure. Where the browser does not shrink
// the page for the keyboard (iOS Safari), the visual viewport is all that tells: it gets
// shorter than the window while the layout stays as tall. A pinch zoom shortens it too — that
// is not a keyboard.

/** Less than this is a toolbar sliding in or out, not a keyboard. */
export const KEYBOARD_MIN = 80

export function keyboardInset(v: {
  /** `window.innerHeight`. */
  windowHeight: number
  /** `visualViewport.height`. */
  viewHeight: number
  /** `visualViewport.scale`. */
  scale: number
}): number {
  if (Math.abs(v.scale - 1) > 0.01) return 0
  const covered = Math.round(v.windowHeight - v.viewHeight)
  return covered >= KEYBOARD_MIN ? covered : 0
}
