/** @jsxRuntime automatic */
import { createContext, useContext, type ComponentType } from 'react'
import {
  Platform,
  StyleSheet,
  Text as RNText,
  type TextProps as RNTextProps,
  type TextStyle,
} from 'react-native'
import {
  faceWeight,
  NATIVE_FACES,
  NATIVE_ITALIC_FACES,
  useTheme,
  type NativeTheme,
} from './theme.tsx'

export type TextVariant = keyof NativeTheme['text']
/** `fg` is the default; the rest map to the palette's foreground steps and status colours. */
export type TextTone =
  'fg' | 'fg2' | 'muted' | 'primary' | 'success' | 'warning' | 'destructive' | 'inverse'

export interface TextProps extends RNTextProps {
  variant?: TextVariant
  tone?: TextTone
  align?: TextStyle['textAlign']
  /** The root of a native selectable text (#1153): the host's text draws it selectable. */
  uiTextView?: boolean
}

/** The host's selectable text (#1153): `UITextView` of react-native-uitextview in the app. */
export type SelectableTextView = ComponentType<RNTextProps & { uiTextView?: boolean }>

/**
 * Inside a native selectable text every piece is the host's own text component (#1153) — its
 * pieces join one text there; elsewhere a piece is React Native's text.
 */
export const FlowSpanContext = createContext<SelectableTextView | null>(null)

/** A piece of running text with no look of its own: it reads as the text around it. */
export function Span(props: RNTextProps) {
  const Piece = useContext(FlowSpanContext) ?? RNText
  return <Piece {...props} />
}

export function toneColor(theme: NativeTheme, tone: TextTone): string {
  const { colors } = theme
  switch (tone) {
    case 'fg2':
      return colors.fg2
    case 'muted':
      return colors.mutedForeground
    case 'primary':
      return colors.primary
    case 'success':
      return colors.success
    case 'warning':
      return colors.warning
    case 'destructive':
      return colors.destructive
    case 'inverse':
      return colors.primaryForeground
    default:
      return colors.foreground
  }
}

/**
  On a phone the weight picks the face's file by name (#692), and so does italic (#977): the file
  is already slanted, so the style says normal. The web keeps the family stack and lets the
  browser pick the weight and the slant.
*/
function nativeFace(
  mono: boolean,
  style: TextStyle | undefined,
  spec: TextStyle,
): TextStyle | null {
  if (Platform.OS === 'web') return null
  const weight = faceWeight(style?.fontWeight ?? spec.fontWeight)
  if (!mono && style?.fontStyle === 'italic')
    return { fontFamily: NATIVE_ITALIC_FACES[weight], fontWeight: 'normal', fontStyle: 'normal' }
  return { fontFamily: NATIVE_FACES[mono ? 'mono' : 'sans'][weight], fontWeight: 'normal' }
}

/** Themed text: `variant` sets size/weight, `tone` the colour; always the brand face. */
export function Text({ variant = 'body', tone = 'fg', align, style, ...props }: TextProps) {
  const theme = useTheme()
  const spec = theme.text[variant]
  const Piece = useContext(FlowSpanContext) ?? RNText
  return (
    <Piece
      {...props}
      style={[
        {
          fontFamily: variant === 'mono' ? theme.font.mono : theme.font.sans,
          fontSize: spec.fontSize,
          lineHeight: spec.lineHeight,
          fontWeight: spec.fontWeight,
          color: toneColor(theme, tone),
          textAlign: align,
        },
        style,
        nativeFace(variant === 'mono', StyleSheet.flatten(style) ?? undefined, spec),
      ]}
    />
  )
}
