// Which Enter sends a message (#964, #969): a plain one, on a device with a real keyboard. Pure.

/** What a browser tells of a pressed key; a phone's keyboard tells only `key`. */
export interface PressedKey {
  key: string
  shiftKey?: boolean
  ctrlKey?: boolean
  altKey?: boolean
  metaKey?: boolean
  isComposing?: boolean
  keyCode?: number
}

/** A plain Enter: no modifier held, and not the Enter that confirms an input method's word. */
export function isSendKey(e: PressedKey): boolean {
  if (e.key !== 'Enter') return false
  if (e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return false
  return !e.isComposing && e.keyCode !== 229
}

/**
 * Whether Enter sends on this device: in a browser with a real keyboard. A touch keyboard — a
 * phone, natively or in its browser — has no Shift+Enter, so its Enter stays the line break.
 */
export function enterSends(os: string, touch: boolean): boolean {
  return os === 'web' && !touch
}
