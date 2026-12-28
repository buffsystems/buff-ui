/** @jsxRuntime automatic */
/*
  The native theme (#629): the same tokens the web paints with, shaped for React Native —
  numbers instead of CSS lengths, one font family name per face, and a 4px spacing grid.
  `NativeProvider` is the single context of `@buff/ui/native`: scheme, icons, locale.
*/
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ComponentType,
  type ReactNode,
} from 'react'
import { AccessibilityInfo, Platform, View, type ViewStyle } from 'react-native'
import { tokens, type Palette } from '../tokens/tokens.ts'
import type { BreathProps } from './Breath.tsx'
import type { IconSet } from './icons.ts'
import type { NativeMarkdownProps } from './NativeMarkdown.tsx'
import { type Locale, type Translate, makeTranslate } from './i18n.ts'
import { notePressStart, onPressStart } from './outside-press.ts'

export type Scheme = 'light' | 'dark'

export interface TextStyleSpec {
  fontSize: number
  lineHeight: number
  fontWeight: '400' | '500' | '600' | '700'
}

export interface NativeTheme {
  scheme: Scheme
  colors: Palette
  /** Corner radii: the base is the web `radius` token (10px), the steps derive from it. */
  radius: { sm: number; md: number; lg: number; full: number }
  /** The spacing grid: `space(2)` = 8. */
  space: (steps: number) => number
  font: { sans: string; mono: string }
  text: {
    title: TextStyleSpec
    heading: TextStyleSpec
    body: TextStyleSpec
    label: TextStyleSpec
    caption: TextStyleSpec
    mono: TextStyleSpec
  }
  /** The touch target floor: every tappable control is at least this tall. */
  touch: number
  /** A card's lift off the screen: a soft shadow in light, none in dark (its tone does it). */
  raised: ViewStyle
}

const BASE_RADIUS = 10

/**
  The phone layers by tone, not by outline (#692): a grey screen with white cards in light, a
  near-black screen with lifted cards in dark. A sheet is
  a screen of its own: cards sit on it the same way. A 1.2:1 hairline round every card read as a
  wireframe. The field edge is stronger so an input is found at a glance.
*/
const SURFACES: Record<Scheme, Partial<Palette>> = {
  light: { background: '#f4f5f8', card: '#ffffff', popover: '#f4f5f8', borderStrong: '#c4c9d4' },
  dark: { background: '#0b0d12', card: '#1b202b', popover: '#13171f', borderStrong: '#3a4052' },
}

const RAISED: Record<Scheme, ViewStyle> = {
  light: { boxShadow: '0 1px 2px rgba(15, 23, 42, 0.05), 0 2px 8px rgba(15, 23, 42, 0.05)' },
  dark: {},
}

export type FontWeight = TextStyleSpec['fontWeight']

/**
  The names a native client registers each face under, one per weight (#692): a custom font on
  iOS/Android is one file per weight, and `fontWeight` alone falls back to the 400 file — the
  app had no hierarchy. The 400 names are the tokens' families, so `theme.font` stays valid.
*/
export const NATIVE_FACES: Record<'sans' | 'mono', Record<FontWeight, string>> = {
  sans: { '400': 'Geist', '500': 'Geist-Medium', '600': 'Geist-SemiBold', '700': 'Geist-Bold' },
  mono: {
    '400': 'Geist Mono',
    '500': 'GeistMono-Medium',
    '600': 'GeistMono-SemiBold',
    '700': 'GeistMono-Bold',
  },
}

/** The sans faces' italic files (#977): iOS slants no face that has none of its own. */
export const NATIVE_ITALIC_FACES: Record<FontWeight, string> = {
  '400': 'Geist-Italic',
  '500': 'Geist-MediumItalic',
  '600': 'Geist-SemiBoldItalic',
  '700': 'Geist-BoldItalic',
}

/** Any style weight onto the four the faces have: 'bold' is 700, lighter is 400, heavier 700. */
export function faceWeight(weight: string | number | undefined): FontWeight {
  if (weight === 'bold') return '700'
  const n = Number(weight)
  if (!Number.isFinite(n) || n < 500) return '400'
  if (n < 600) return '500'
  return n < 700 ? '600' : '700'
}

function fontFamily(face: { family: string; fallback: string }): string {
  // The web keeps a fallback stack while the brand face loads; a native client registers
  // the face under its single name.
  return Platform.OS === 'web' ? `${face.family}, ${face.fallback}` : face.family
}

export function makeTheme(scheme: Scheme): NativeTheme {
  return {
    scheme,
    colors: { ...(scheme === 'dark' ? tokens.dark : tokens.light), ...SURFACES[scheme] },
    radius: { sm: BASE_RADIUS - 4, md: BASE_RADIUS, lg: BASE_RADIUS + 6, full: 999 },
    space: (steps) => steps * 4,
    font: { sans: fontFamily(tokens.fonts.sans), mono: fontFamily(tokens.fonts.mono) },
    text: {
      title: { fontSize: 22, lineHeight: 28, fontWeight: '700' },
      heading: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
      body: { fontSize: 15, lineHeight: 21, fontWeight: '400' },
      label: { fontSize: 13, lineHeight: 18, fontWeight: '500' },
      caption: { fontSize: 12, lineHeight: 16, fontWeight: '400' },
      mono: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
    },
    touch: 44,
    raised: RAISED[scheme],
  }
}

/** What only the host app can do for the package's components. */
export interface NativeHost {
  /** Puts a text on the clipboard: a code block's «copy». */
  copy?: (text: string) => void
  /** Opens a web or mail address outside the app; without it the platform's own way is used. */
  openUrl?: (url: string) => void
  /**
   * Draws an SVG picture (#1029): what a formula of an answer is drawn with — `SvgXml` of
   * react-native-svg in the app. Without it a formula is shown as its source.
   */
  svg?: ComponentType<{ xml: string; width: number; height: number; color: string }>
  /**
   * Draws any icon of Lucide's whole set by its name (#1241), `fallback` where the set lacks it.
   * Without it a chat's chosen icon is a dot of its colour.
   */
  chatGlyph?: ComponentType<{ name: string; size: number; color: string; fallback: ReactNode }>
  /**
   * Draws running text natively (#1165): `EnrichedMarkdownText` of react-native-enriched-markdown
   * in the app, on Android and iOS alike — measured and drawn by one layout, its whole text
   * selectable with handles. Without it running text is React Native's text.
   */
  markdownText?: ComponentType<NativeMarkdownProps>
  /**
   * Whether some text of the screen is selected now, and the way to put that selection away
   * (#1303): a chat the agent writes in stands still while the reader selects text in it.
   * Absent — it goes on as the text comes.
   */
  selection?: { active: () => Promise<boolean>; clear: () => Promise<void> }
  /**
   * Its children fade and come back on and on, run by the system (#1303): the waiting mark. Absent
   * — CSS on the web, still elsewhere.
   */
  breath?: ComponentType<BreathProps>
  /**
   * Keeps its children clear of the system's bars (#1283). An overlay drawn in a window of its own
   * (`ReaderModal`) is outside the app's safe area: without this its last row lies under the
   * navigation bar. Absent — the overlay fills the window.
   */
  safeArea?: ComponentType<{ children: ReactNode }>
}

interface NativeContextValue {
  theme: NativeTheme
  icons: IconSet
  locale: Locale
  t: Translate
  host: NativeHost
  /** The width the tree is drawn in, when it is not the window's (a device's frame in a showcase). */
  width: number | undefined
  /** Android's screen reader is on (false elsewhere): an overlay is then drawn in its own window. */
  androidReader: boolean
}

const NO_HOST: NativeHost = {}

const NativeContext = createContext<NativeContextValue | null>(null)

export interface NativeProviderProps {
  scheme?: Scheme
  /** The icon implementation: lucide-react on the web showcase, lucide-react-native in the app. */
  icons: IconSet
  locale?: Locale
  host?: NativeHost
  /** The width of the frame the tree is drawn in; absent — the window's own. */
  width?: number
  children: ReactNode
}

/** Wrap the app (or a story) once; every `@buff/ui/native` component reads from it. */
export function NativeProvider({
  scheme = 'light',
  icons,
  locale = 'ru',
  host = NO_HOST,
  width,
  children,
}: NativeProviderProps) {
  // Read once, at the root: an overlay that opens later already knows it (C2-08) — learning it
  // inside the overlay re-created it a moment after it opened, and the reader's focus was lost.
  const [androidReader, setAndroidReader] = useState(false)
  useEffect(() => {
    if (Platform.OS !== 'android') return
    let live = true
    void AccessibilityInfo.isScreenReaderEnabled().then((on) => live && setAndroidReader(on))
    const heard = AccessibilityInfo.addEventListener('screenReaderChanged', setAndroidReader)
    return () => {
      live = false
      heard.remove()
    }
  }, [])
  const value = useMemo<NativeContextValue>(
    () => ({
      theme: makeTheme(scheme),
      icons,
      locale,
      t: makeTranslate(locale),
      host,
      width,
      androidReader,
    }),
    [scheme, icons, locale, host, width, androidReader],
  )
  return (
    <NativeContext.Provider value={value}>
      {/* Every press in the app starts here last: a small menu open elsewhere closes (#1089). */}
      <View style={{ flex: 1 }} {...onPressStart(notePressStart)}>
        {children}
      </View>
    </NativeContext.Provider>
  )
}

function useNative(): NativeContextValue {
  const value = useContext(NativeContext)
  if (!value) throw new Error('@buff/ui/native: wrap the tree in <NativeProvider>')
  return value
}

export function useTheme(): NativeTheme {
  return useNative().theme
}

/** The width of the frame the tree is drawn in; undefined — the window is the frame. */
export function useFrameWidth(): number | undefined {
  return useNative().width
}

/** Whether Android's screen reader is on; false on every other platform. */
export function useAndroidReader(): boolean {
  return useNative().androidReader
}

export function useHost(): NativeHost {
  return useNative().host
}

export function useIcons(): IconSet {
  return useNative().icons
}

export function useLocale(): Locale {
  return useNative().locale
}

/** The translator of the provider's locale: `t('home.title')`. */
export function useT(): Translate {
  return useNative().t
}
