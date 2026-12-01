/** @jsxRuntime automatic */
import { useEffect, useState } from 'react'
import { ScrollView, View } from 'react-native'
import { loadedTypeset, loadTypeset, type MathPicture } from './math-svg.ts'
import { Text } from './Text.tsx'
import { useHost, useTheme } from './theme.tsx'

/**
 * A formula as it was written (#1029), delimiters and all: one still being written, or one that
 * could not be drawn — whole, in the code face, never in fragments.
 */
export function MathSource({ source }: { source: string }) {
  const theme = useTheme()
  return (
    <Text variant="mono" style={{ color: theme.colors.fg2 }}>
      {source}
    </Text>
  )
}

/** Whether this app draws formulas: its host gave the SVG component. */
export function useDrawsMath(): boolean {
  return useHost().svg !== undefined
}

/** The picture of a formula; null — not drawn (yet): no SVG in the host, MathJax on its way, or unreadable. */
function usePicture(tex: string, display: boolean, open = false): MathPicture | null {
  const draws = useDrawsMath()
  const [typeset, setTypeset] = useState(loadedTypeset)
  useEffect(() => {
    if (!draws || typeset) return
    let live = true
    void loadTypeset().then(
      (loaded) => live && setTypeset(() => loaded),
      () => undefined,
    )
    return () => {
      live = false
    }
  }, [draws, typeset])
  return draws && typeset && !open ? typeset(tex, display) : null
}

function Picture({ picture, size, label }: { picture: MathPicture; size: number; label: string }) {
  const theme = useTheme()
  const { svg: Svg } = useHost()
  if (!Svg) return null
  const width = picture.width * size
  const height = picture.height * size
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={{ width, height }}>
      <Svg xml={picture.xml} width={width} height={height} color={theme.colors.foreground} />
    </View>
  )
}

/**
 * A formula inside a line: a picture standing in the text, lowered by what hangs below its
 * baseline (a subscript, the lower half of a fraction). A formula set apart never comes here:
 * the Markdown gives it lines of its own, wherever it sits (`BlockMath`).
 */
export function InlineMath({
  tex,
  display,
  source,
}: {
  tex: string
  display: boolean
  source: string
}) {
  const theme = useTheme()
  const picture = usePicture(tex, display)
  if (!picture) return <MathSource source={source} />
  // A picture in a line does not make the line taller (#1038): one taller than the line would
  // overprint the lines around it, so it is drawn smaller — as tall as the line at most.
  const body = theme.text.body
  const size = Math.min(body.fontSize, body.lineHeight / picture.height)
  return (
    <View testID="prose-math-inline" style={{ transform: [{ translateY: picture.depth * size }] }}>
      <Picture picture={picture} size={size} label={source} />
    </View>
  )
}

/**
 * A formula set apart. A phone is narrower than many formulas: it scrolls sideways in its own
 * box, the page does not.
 *
 * `flexGrow: 0` (#1038): React Native's sideways scroll box grows into any spare height of its
 * column. A box that hugs its content inside a screen of a known height — the person's bubble —
 * is laid out with that screen's height to spare, so each formula took ~800 px of empty bubble
 * and the chat could not reach its end. The box is as tall as the formula, wherever it stands.
 */
export function BlockMath({ tex, source, open }: { tex: string; source: string; open?: boolean }) {
  const theme = useTheme()
  const picture = usePicture(tex, true, open)
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator
      // It may stand in a table's cell: the table scrolls sideways too.
      nestedScrollEnabled
      testID="prose-math"
      style={{ flexGrow: 0 }}
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: picture ? 'center' : 'flex-start',
        paddingVertical: theme.space(1),
      }}
    >
      {picture ? (
        <Picture picture={picture} size={theme.text.body.fontSize} label={source} />
      ) : (
        <Text selectable>
          <MathSource source={source} />
        </Text>
      )}
    </ScrollView>
  )
}
