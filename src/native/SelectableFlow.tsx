/** @jsxRuntime automatic */
import { createContext, Fragment, memo, useContext, type ReactNode } from 'react'
import { Linking, type TextStyle } from 'react-native'
import { InlineCode } from './Code.tsx'
import { parseAddresses, parseInline, type Block } from './markdown.ts'
import { InlineMath, useDrawsMath } from './Math.tsx'
import { ProseAnchorsContext } from './prose-anchors.tsx'
import { flowMarkdown, plainMarkdown } from './flow-markdown.ts'
import { NativeMarkdown } from './NativeMarkdown.tsx'
import { Span, Text } from './Text.tsx'
import { useHost, useTheme } from './theme.tsx'
import { MarkedWords, ProseMarksContext } from './prose-marks.tsx'

/** The blocks that read as running text: they join one selectable text (#947). */
export type FlowBlock = Extract<Block, { kind: 'heading' | 'paragraph' | 'list' }>

export const isFlow = (block: Block): block is FlowBlock =>
  block.kind === 'heading' || block.kind === 'paragraph' || block.kind === 'list'

/**
 * Files named in running text (R2-35): the screen that shows a chat says which `code` reads as
 * one of its files and opens it. Without it code is only code.
 */
export interface ProseFiles {
  /**
   * The file a piece of inline code or a link without a scheme names — only one that is there
   * (#1048): null — it is code (`react-dom/client`), or no such file; it is then plain text.
   */
  fileOf: (code: string) => string | null
  open: (path: string) => void
  /**
   * A picture of the text (#1047) as the screen read it; undefined — being read; null — none to
   * show (it is its name). A new value of the context draws what was read since. `near` false — it
   * is far from the screen (#1295): only what the phone keeps is given, nothing is asked for.
   */
  picture?: (src: string, near: boolean) => { uri: string } | { svg: string } | null | undefined
  /**
   * Opens the picture's file (#1293): the text draws a small preview, the file itself is read only
   * when it is asked for. Absent — a picture is not pressed.
   */
  openPicture?: (src: string) => void
}
export const ProseFilesContext = createContext<ProseFiles | null>(null)

/** A name as a document at `file` writes it, read from that document's folder (#1047, #1048). */
function beside(file: string, name: string): string {
  if (name.startsWith('/') || name.startsWith('~') || /^[a-z][a-z\d+.-]*:/i.test(name)) return name
  const parts = file.split('/').slice(0, -1)
  for (const part of name.split('/')) {
    if (!part || part === '.') continue
    if (part !== '..') parts.push(part)
    else if (parts.length) parts.pop()
    else return name
  }
  return parts.join('/')
}

/**
 * The files of a document shown on its own (a Markdown file's preview): the names in it are read
 * from its folder, not from the chat's.
 */
export function besideFiles(files: ProseFiles, file: string): ProseFiles {
  return {
    fileOf: (text) => files.fileOf(beside(file, text)),
    open: files.open,
    ...(files.picture
      ? { picture: (src: string, near: boolean) => files.picture!(beside(file, src), near) }
      : {}),
    ...(files.openPicture
      ? { openPicture: (src: string) => files.openPicture!(beside(file, src)) }
      : {}),
  }
}

/**
 * Whether formulas are read in this text (#1038): in an answer they are; the person's own message
 * is shown as typed.
 */
export const ProseMathContext = createContext(true)

/** A link of running text: where it leads and what opens it. */
interface FlowLink {
  key: string
  label: string
  file: boolean
  open: () => void
}

function useLinks(): (text: string) => FlowLink[] {
  const { openUrl } = useHost()
  const files = useContext(ProseFilesContext)
  const anchors = useContext(ProseAnchorsContext)
  // A `#anchor` is a heading of the same text (#1001): it scrolls there, never leaves the app.
  const web = (url: string) => () =>
    url.startsWith('#')
      ? anchors?.go(decodeURIComponent(url.slice(1)))
      : openUrl
        ? openUrl(url)
        : void Linking.openURL(url).catch(() => undefined)
  const math = useContext(ProseMathContext)
  return (text) =>
    parseInline(text, { math }).flatMap((part): FlowLink[] => {
      if (part.kind === 'link' && part.file) {
        const file = files?.fileOf(part.url) ?? null
        return file
          ? [{ key: part.url, label: part.text, file: true, open: () => files!.open(file) }]
          : []
      }
      if (part.kind === 'link')
        return [{ key: part.url, label: part.text, file: false, open: web(part.url) }]
      if (part.kind !== 'code' || !files) return []
      const path = files.fileOf(part.text)
      return path ? [{ key: path, label: part.text, file: true, open: () => files.open(path) }] : []
    })
}

/** How emphasis reads (#977). */
const MARKED: Record<'bold' | 'italic' | 'strike', TextStyle> = {
  bold: { fontWeight: '600' },
  italic: { fontStyle: 'italic' },
  strike: { textDecorationLine: 'line-through' },
}

/**
 * Inline: **bold**, *italic*, ~~struck~~, `code` and links (R2-35) — a web address, and a
 * file's name where the screen knows its files. Every piece is a text, a link among them pressed
 * as a link.
 */
export function InlineSpans({ text }: { text: string }) {
  const theme = useTheme()
  const links = useLinks()(text)
  const open = (key: string) => links.find((l) => l.key === key)?.open
  const files = useContext(ProseFilesContext)
  const math = useContext(ProseMathContext)
  return parseInline(text, { math }).map((part, i) => {
    if (part.kind === 'bold' || part.kind === 'italic' || part.kind === 'strike')
      return (
        <Text key={i} style={MARKED[part.kind]}>
          {part.text}
        </Text>
      )
    if (part.kind === 'code') {
      const path = files?.fileOf(part.text) ?? null
      const press = path ? open(path) : undefined
      return (
        <InlineCode key={i} {...(press ? { onPress: press } : {})}>
          {part.text}
        </InlineCode>
      )
    }
    if (part.kind === 'image') return <Span key={i}>{part.alt || part.src}</Span>
    // A link to a file that is not there (#1048) is its words: nothing to press, nothing to fail.
    if (part.kind === 'link' && part.file && !links.some((l) => l.key === part.url))
      return <Span key={i}>{part.text}</Span>
    if (part.kind === 'link') {
      const press = open(part.url)
      return (
        <Text
          key={i}
          {...(press ? { onPress: press, accessibilityRole: 'link' as const } : {})}
          style={{ color: theme.colors.primary, textDecorationLine: 'underline' }}
        >
          {part.text}
        </Text>
      )
    }
    if (part.kind === 'math')
      return <InlineMath key={i} tex={part.text} display={part.display} source={part.source} />
    return <MarkedWords key={i} text={part.text} />
  })
}

const textOf = (block: FlowBlock): string =>
  block.kind === 'list' ? block.items.join('\n') : block.text

/** The same words in the same blocks: every word of an answer makes new blocks of its whole text. */
const sameBlocks = (a: readonly FlowBlock[], b: readonly FlowBlock[]): boolean =>
  a.length === b.length && JSON.stringify(a) === JSON.stringify(b)

const hasMath = (text: string): boolean => parseInline(text).some((part) => part.kind === 'math')

/**
 * Headings, paragraphs and lists in a row as ONE text (#947): a selection with handles runs from
 * any character to any other across them, as in Claude and ChatGPT; a text per block let it reach
 * only that block's end.
 *
 * Where the host draws Markdown natively (#1165) the flow is that view on Android and iOS alike:
 * one layout measures and draws it, so nothing is cut — React Native's text measured an answer by
 * one layout and drew it by another, and on Android lost its last lines; iOS's own text copies
 * only whole. A drawn formula is a picture, and the view holds text only (#1029): a flow with one
 * is React Native's text, as is every flow where the host gives no such view.
 */
export const SelectableFlow = memo(Flow, (was, now) => sameBlocks(was.blocks, now.blocks))

function Flow({ blocks }: { blocks: FlowBlock[] }) {
  const theme = useTheme()
  const { markdownText } = useHost()
  const files = useContext(ProseFilesContext)
  const marks = useContext(ProseMarksContext)
  const math = useContext(ProseMathContext)
  const pictures =
    useDrawsMath() && math && blocks.some((b) => b.kind !== 'heading' && hasMath(textOf(b)))
  if (markdownText && !pictures)
    return (
      <NativeMarkdown
        markdown={flowMarkdown(blocks, { math, fileOf: files?.fileOf, marks: marks?.held })}
      />
    )
  const gap = (key: string, height: number): ReactNode => (
    <Text key={key} style={{ fontSize: height * 0.6, lineHeight: height }}>
      {'\n\n'}
    </Text>
  )
  const body = blocks.map((block, i) => {
    const lead =
      i > 0 ? gap(`g${i}`, block.kind === 'heading' ? theme.space(5) : theme.space(3)) : null
    switch (block.kind) {
      case 'heading': {
        const top = block.level === 1 ? theme.text.heading : { fontSize: 15, lineHeight: 20 }
        return (
          <Fragment key={i}>
            {lead}
            <Text style={{ ...top, fontWeight: '600' }}>{block.text}</Text>
          </Fragment>
        )
      }
      case 'list': {
        // Items with paragraphs under them stand apart, or they run into each other (#954).
        const gap = block.items.some((item) => item.includes('\n')) ? '\n\n' : '\n'
        return (
          <Fragment key={i}>
            {lead}
            {block.items.map((item, j) => (
              <Fragment key={j}>
                {j > 0 && <Span>{gap}</Span>}
                <Text tone="muted">
                  {block.ordered ? `${(block.start ?? 1) + j}.\u00a0` : '•\u00a0\u00a0'}
                </Text>
                <InlineSpans text={item} />
              </Fragment>
            ))}
          </Fragment>
        )
      }
      default:
        return (
          <Fragment key={i}>
            {lead}
            <InlineSpans text={block.text} />
          </Fragment>
        )
    }
  })
  return (
    <Text selectable testID="prose-flow">
      {body}
    </Text>
  )
}

/**
 * Plain text with the same selection (#947): the person's own message in its bubble. A web
 * address in it opens by a press (C1-12).
 */
export function SelectableText({ text, color }: { text: string; color: string }) {
  const { openUrl, markdownText } = useHost()
  if (markdownText) return <NativeMarkdown markdown={plainMarkdown(text)} color={color} />
  const style: TextStyle = { color }
  return (
    <Text selectable style={style}>
      {parseAddresses(text).map((part, i) =>
        part.kind === 'link' ? (
          <Text
            key={i}
            accessibilityRole="link"
            onPress={() =>
              openUrl ? openUrl(part.url) : void Linking.openURL(part.url).catch(() => undefined)
            }
            style={{ ...style, textDecorationLine: 'underline' }}
          >
            {part.text}
          </Text>
        ) : (
          <Span key={i}>{part.kind === 'image' ? part.alt : part.text}</Span>
        ),
      )}
    </Text>
  )
}
