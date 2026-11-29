/** @jsxRuntime automatic */
import { createContext, useMemo, useRef, type ComponentRef, type ReactNode } from 'react'
import { ScrollView, type StyleProp, type ViewStyle } from 'react-native'

/**
 * Where a text's headings stand, for its `#anchor` links (#1001): a document's table of contents
 * goes to its own sections. `at` — a section's place in the text; `go` — scroll to it.
 */
export interface ProseAnchors {
  at: (anchor: string, y: number) => void
  go: (anchor: string) => void
}

export const ProseAnchorsContext = createContext<ProseAnchors | null>(null)

/** A scrolling page of Markdown whose `#anchor` links scroll it to their headings. */
export function AnchoredScroll({
  children,
  contentContainerStyle,
}: {
  children: ReactNode
  contentContainerStyle?: StyleProp<ViewStyle>
}) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null)
  const places = useRef(new Map<string, number>())
  const anchors = useMemo<ProseAnchors>(
    () => ({
      at: (anchor, y) => void places.current.set(anchor, y),
      go: (anchor) => {
        const y = places.current.get(anchor)
        if (y !== undefined) scroll.current?.scrollTo({ y, animated: true })
      },
    }),
    [],
  )
  return (
    <ScrollView ref={scroll} {...(contentContainerStyle ? { contentContainerStyle } : {})}>
      <ProseAnchorsContext.Provider value={anchors}>{children}</ProseAnchorsContext.Provider>
    </ScrollView>
  )
}
