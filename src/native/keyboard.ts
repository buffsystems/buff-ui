import { useEffect, useState } from 'react'
import { Keyboard, Platform } from 'react-native'

/** Whether the keyboard is on the screen (#935): iOS tells before it moves, Android after. */
export function useKeyboardShown(): boolean {
  const [shown, setShown] = useState(false)
  useEffect(() => {
    const ios = Platform.OS === 'ios'
    const subs = [
      Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', () => setShown(true)),
      Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setShown(false)),
    ]
    return () => {
      for (const s of subs) s?.remove?.()
    }
  }, [])
  return shown
}

/**
 * Called when the keyboard leaves the screen (#1072): Android's «back» hides it and leaves the
 * box focused — a composer that opens with the focus would stay open over nothing.
 */
export function useKeyboardHidden(onHidden: () => void): void {
  useEffect(() => {
    const sub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      onHidden,
    )
    return () => sub?.remove?.()
  }, [onHidden])
}
