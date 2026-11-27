import { Platform, type TextInputProps } from 'react-native'

import { enterSends, isSendKey, type PressedKey } from '../shared/send-key.ts'

export { enterSends, isSendKey, type PressedKey }

const touchOnly = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(hover: none) and (pointer: coarse)').matches

/**
 * A composer's text field: Enter sends, Shift+Enter breaks the line — where `enterSends`. An Enter
 * with nothing to send does nothing: it is not a line break either.
 */
export function sendOnEnter(
  onSend: (() => void) | undefined,
  can: boolean,
): Pick<TextInputProps, 'onKeyPress'> {
  if (!enterSends(Platform.OS, touchOnly())) return {}
  return {
    onKeyPress(e) {
      if (!isSendKey(e.nativeEvent as PressedKey)) return
      e.preventDefault()
      if (can) onSend?.()
    },
  }
}
