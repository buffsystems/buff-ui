import { AccessibilityInfo, findNodeHandle, Platform } from 'react-native'

/*
  Where a screen reader's focus goes back to when an overlay closes (#972: R1-07, R7-01, R8-03,
  R9-01). Deterministic, no timers: the control pressed last is the one that opened the overlay.
  Buttons and rows note themselves when pressed; an overlay takes that note as it opens and gives
  the focus back to it as it closes. Without it the platform puts the focus at the screen's first
  element, and a person hears the page from its top again.
*/

type Target = Parameters<typeof findNodeHandle>[0]

let pressed: Target = null

/** A control was pressed: it may be opening an overlay. */
export function notePressed(target: unknown): void {
  pressed = (target as Target) ?? null
}

/** The control that opened the overlay being mounted now; taken once. */
export function takeOpener(): Target {
  const opener = pressed
  pressed = null
  return opener
}

/** Moves the screen reader's focus to a host element; a missing one is left alone. */
export function focusOn(target: Target): void {
  if (!target) return
  // The control may be gone by now — a row that opened the sheet which deleted it: there is
  // nothing to return to, and asking the platform to focus a view it no longer has is an error.
  if ((target as { isConnected?: boolean }).isConnected === false) return
  // In a browser the element itself takes the focus: there is no node handle to ask for.
  if (Platform.OS === 'web') return void (target as { focus?: () => void }).focus?.()
  try {
    const node = findNodeHandle(target)
    if (node != null) AccessibilityInfo.setAccessibilityFocus(node)
  } catch {
    // A control that is gone by now (its screen was replaced): nothing to return to.
  }
}

/**
 * An overlay closes: the focus goes back to its opener — and the opener stays noted, so an
 * overlay that opens in its place (a menu's row led to a confirmation) returns there too, not to
 * the row of the menu that is gone.
 */
export function returnTo(opener: Target): void {
  pressed = opener
  focusOn(opener)
}
