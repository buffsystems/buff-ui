/** @jsxRuntime automatic */
/*
  The files staged for a message (autonomous-dev/cloud-front#1206): many picked at once scroll in a
  strip of their own, so the text box and «Send» stay on the screen.
*/
import type { ReactNode } from 'react'
import { ScrollView } from 'react-native'

/** About three and a half chips: the cut one says there is more below. */
const STRIP_HEIGHT = 160

export function StagedScroll({ children }: { children: ReactNode }) {
  return (
    <ScrollView
      style={{ maxHeight: STRIP_HEIGHT, flexGrow: 0 }}
      nestedScrollEnabled
      // With the keyboard up, «✕» takes the file off at the first tap.
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  )
}
