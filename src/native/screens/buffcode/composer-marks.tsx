/** @jsxRuntime automatic */
import { Platform, Text as RNText, View, type TextStyle } from 'react-native'
import { fieldPieces, markPieces } from '../../../shared/chat/attachment-marks.ts'
import { useTheme } from '../../theme.tsx'

/** How a mark is tinted among the words of the box (#1146). */
function useMarkTint(): TextStyle {
  const c = useTheme().colors
  return { backgroundColor: c.brandSoft, color: c.primary }
}

/**
 * The box's text as spans (#1146): a phone's text field takes styled children, so a mark —
 * «[Картинка 1]» of an attachment the message holds — is tinted where it stands.
 */
export function MarkedSpans({
  text,
  marks,
  lineHeight,
}: {
  text: string
  marks: ReadonlySet<number>
  /** The lines' height where the spans carry it instead of the field (`heightInSpans`). */
  lineHeight?: number
}) {
  const tint = useMarkTint()
  return fieldPieces(text, marks).map((piece, i) => {
    const height = piece.leads && lineHeight !== undefined ? { lineHeight } : null
    return piece.kind === 'mark' ? (
      <RNText key={i} style={[tint, height]}>
        {piece.label}
      </RNText>
    ) : (
      <RNText key={i} style={height}>
        {piece.text}
      </RNText>
    )
  })
}

/** A browser's text field takes no children: the same letters under it, only the marks seen. */
export function MarksUnder({
  text,
  marks,
  style,
  scrolled,
}: {
  text: string
  marks: ReadonlySet<number>
  style: TextStyle
  /** How far the field is scrolled: the marks move with its text. */
  scrolled: number
}) {
  const tint = useMarkTint()
  return (
    <View pointerEvents="none" style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      <RNText
        style={[
          style,
          { color: 'transparent', maxHeight: undefined, transform: [{ translateY: -scrolled }] },
        ]}
      >
        {markPieces(text, marks).map((piece, i) =>
          piece.kind === 'mark' ? (
            <RNText key={i} style={{ backgroundColor: tint.backgroundColor }}>
              {piece.label}
            </RNText>
          ) : (
            piece.text
          ),
        )}
      </RNText>
    </View>
  )
}

/** A browser's field without its scroll bar: the bar would narrow the text and shift its lines. */
export const WEB_NO_SCROLLBAR = { scrollbarWidth: 'none' } as unknown as TextStyle

/** Where the box's marks are drawn: inside the field on a phone, under it in a browser. */
export const marksInside = Platform.OS !== 'web'

/**
 * Android (#1309): a field's line height is put on every span apart, and on a key press the system
 * lays the text out again from the start of the span the paragraph shares with the one above. A
 * span that starts after a mark loses the mark for a frame — the text jumps at every letter. So the
 * height is only on spans that begin a paragraph; it holds for the whole of it.
 */
export const heightInSpans = Platform.OS === 'android'
