/** @jsxRuntime automatic */
import { memo, useContext, useMemo } from 'react'
import { Linking } from 'react-native'
import { linkTarget } from './flow-markdown.ts'
import { ProseAnchorsContext } from './prose-anchors.tsx'
import { SelectionCopied } from './still.ts'
import { ProseMarksContext } from './prose-marks.tsx'
import { ProseFilesContext } from './SelectableFlow.tsx'
import {
  NATIVE_FACES,
  NATIVE_ITALIC_FACES,
  useHost,
  useT,
  useTheme,
  type NativeTheme,
} from './theme.tsx'

interface BlockStyle {
  fontFamily: string
  fontSize: number
  lineHeight: number
  color: string
  marginTop?: number
  marginBottom: number
}

/** The look the package gives the host's Markdown view: of its text only — blocks are its own. */
export interface NativeMarkdownStyle {
  paragraph: BlockStyle
  h1: BlockStyle
  h2: BlockStyle
  h3: BlockStyle
  list: BlockStyle & {
    markerColor: string
    bulletColor: string
    marginLeft: number
    gapWidth: number
  }
  strong: { fontFamily: string; fontWeight: 'normal' }
  em: { fontFamily: string; fontStyle: 'normal' }
  strikethrough: { color: string }
  code: {
    fontFamily: string
    fontSize: number
    color: string
    backgroundColor: string
    borderColor: string
  }
  link: { color: string; underline: boolean }
  linkVariants: Record<
    string,
    { color: string; underline: boolean; backgroundColor?: string; fontFamily?: string }
  >
}

/**
 * What the host's Markdown view takes (#1165): the props of `EnrichedMarkdownText` of
 * react-native-enriched-markdown the package uses. One native text on Android and iOS: it is
 * measured and drawn by the same layout, and selects any part of itself with handles.
 */
export interface NativeMarkdownProps {
  markdown: string
  markdownStyle: NativeMarkdownStyle
  flavor: 'github'
  selectable: boolean
  onLinkPress: (event: { url: string }) => void
  onSelectionCopy: () => void
  selectionMenuConfig: { copy: { label: string }; copyAsMarkdown: { label: string } }
}

/** On a phone the face is picked by its file's name (#692): the weight is in it. */
function markdownStyle(theme: NativeTheme, color: string | undefined): NativeMarkdownStyle {
  const c = theme.colors
  const sans = NATIVE_FACES.sans
  const body = theme.text.body
  const fg = color ?? c.foreground
  const text = {
    fontFamily: sans['400'],
    fontSize: body.fontSize,
    lineHeight: body.lineHeight,
    color: fg,
  }
  const heading = (spec: { fontSize: number; lineHeight: number }): BlockStyle => ({
    ...text,
    ...spec,
    fontFamily: sans['600'],
    marginTop: theme.space(2),
    marginBottom: theme.space(3),
  })
  return {
    paragraph: { ...text, marginBottom: theme.space(3) },
    h1: heading(theme.text.heading),
    h2: heading({ fontSize: 15, lineHeight: 20 }),
    h3: heading({ fontSize: 15, lineHeight: 20 }),
    list: {
      ...text,
      marginBottom: theme.space(3),
      markerColor: c.mutedForeground,
      bulletColor: c.mutedForeground,
      marginLeft: 0,
      gapWidth: theme.space(1.5),
    },
    strong: { fontFamily: sans['600'], fontWeight: 'normal' },
    em: { fontFamily: NATIVE_ITALIC_FACES['400'], fontStyle: 'normal' },
    strikethrough: { color: fg },
    code: {
      fontFamily: NATIVE_FACES.mono['400'],
      fontSize: theme.text.mono.fontSize,
      color: c.foreground,
      backgroundColor: c.codeBg,
      borderColor: c.codeBg,
    },
    // A link in a text of its own colour (the person's bubble) keeps that colour, underlined.
    link: { color: color ?? c.primary, underline: true },
    linkVariants: {
      // A file of the chat: code that opens it, in the link's colour (R2-35).
      '^buff-file:': { color: c.primary, underline: false },
      // An attachment's mark (#1146): tinted, as on the web.
      '^buff-mark:': {
        color: c.primary,
        underline: false,
        backgroundColor: c.brandSoft,
        fontFamily: sans['600'],
      },
    },
  }
}

/**
 * Running text drawn by the host's Markdown view; a press on a link goes where the package lets it.
 * `color` — the text's own colour, where it stands on a tint (the person's bubble).
 */
export const NativeMarkdown = memo(function NativeMarkdown({
  markdown,
  color,
}: {
  markdown: string
  color?: string
}) {
  const theme = useTheme()
  const t = useT()
  const { markdownText: View, openUrl } = useHost()
  const files = useContext(ProseFilesContext)
  const anchors = useContext(ProseAnchorsContext)
  const marks = useContext(ProseMarksContext)
  const copied = useContext(SelectionCopied)
  const style = useMemo(() => markdownStyle(theme, color), [theme, color])
  if (!View) return null
  const press = ({ url }: { url: string }): void => {
    const target = linkTarget(url)
    if (target?.kind === 'web' && openUrl) openUrl(target.url)
    else if (target?.kind === 'web') void Linking.openURL(target.url).catch(() => undefined)
    else if (target?.kind === 'anchor') anchors?.go(target.name)
    else if (target?.kind === 'file') files?.open(target.path)
    else if (target?.kind === 'mark') marks?.onMark?.(target.n)
  }
  return (
    <View
      markdown={markdown}
      markdownStyle={style}
      flavor="github"
      selectable
      onLinkPress={press}
      onSelectionCopy={copied}
      selectionMenuConfig={{
        copy: { label: t('common.selectionCopy') },
        copyAsMarkdown: { label: t('common.selectionCopyMarkdown') },
      }}
    />
  )
})
