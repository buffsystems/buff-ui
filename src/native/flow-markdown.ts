// Running text for the host's native Markdown view (#1165): the blocks the package read, written
// back as Markdown. Pure, so it is tested on its own.
import { markPieces } from '../shared/chat/attachment-marks.ts'
import { parseAddresses, parseInline, type Block, type Inline } from './markdown.ts'

type FlowBlock = Extract<Block, { kind: 'heading' | 'paragraph' | 'list' }>

/** A link to one of the chat's files, by its path. */
const FILE = 'buff-file:'
/** A press on an attachment's mark (#1146), by its number. */
const MARK = 'buff-mark:'

/** What the text is read with: the same as React Native's text reads it. */
export interface FlowSource {
  /** Formulas are found (they stay as typed: a flow with a drawn one is not given to the view). */
  math: boolean
  /** The file a piece of code or a link without a scheme names (R2-35, #1048); null — none. */
  fileOf?: ((name: string) => string | null) | undefined
  /** The numbers of the message's attachments: their marks are presses (#1146). */
  marks?: ReadonlySet<number> | null | undefined
}

/** Where a press on a link leads; null — nowhere: a text never opens another app's scheme. */
export type FlowTarget =
  | { kind: 'web'; url: string }
  | { kind: 'anchor'; name: string }
  | { kind: 'file'; path: string }
  | { kind: 'mark'; n: number }

export function linkTarget(url: string): FlowTarget | null {
  if (/^(https?:\/\/|mailto:)/i.test(url)) return { kind: 'web', url }
  if (url.startsWith('#')) return { kind: 'anchor', name: decodeURIComponent(url.slice(1)) }
  if (url.startsWith(FILE))
    return { kind: 'file', path: decodeURIComponent(url.slice(FILE.length)) }
  const mark = new RegExp(`^${MARK}(\\d+)$`).exec(url)
  return mark ? { kind: 'mark', n: Number(mark[1]) } : null
}

/** Words as words: every mark Markdown could read in them is escaped. */
function words(text: string): string {
  return text.replace(/[\\`*_[\]()<>~|#!]/g, (mark) => `\\${mark}`)
}

/** A line that would open a block of its own (`1.`, `-`, `+`) stays a line of words. */
const asLine = (line: string): string =>
  line
    .replace(/^\d+[.)]/, (marker) => `${marker.slice(0, -1)}\\${marker.slice(-1)}`)
    .replace(/^[-+]\s/, (marker) => `\\${marker}`)

const link = (label: string, url: string): string => `[${label}](${url})`

/** Inline pieces as Markdown; `inLink` — inside a link's words, where no other link may stand. */
function inline(text: string, source: FlowSource, inLink = false): string {
  return parseInline(text, { math: source.math })
    .map((part) => piece(part, source, inLink))
    .join('')
}

function piece(part: Inline, source: FlowSource, inLink: boolean): string {
  switch (part.kind) {
    case 'bold':
      return `**${inline(part.text, source, inLink)}**`
    case 'italic':
      return `*${inline(part.text, source, inLink)}*`
    case 'strike':
      return `~~${inline(part.text, source, inLink)}~~`
    case 'code': {
      const path = inLink ? null : (source.fileOf?.(part.text) ?? null)
      const code = `\`${part.text}\``
      return path ? link(code, FILE + encodeURIComponent(path)) : code
    }
    case 'image':
      return words(part.alt || part.src)
    case 'math':
      return words(part.source)
    case 'link': {
      // Inside a link's words a link is its words only: a bare address reads as a link to itself,
      // and reading its words again would find that link forever.
      if (inLink) return words(part.text)
      const label = inline(part.text, source, true)
      if (!part.file) return link(label, part.url)
      const path = source.fileOf?.(part.url) ?? null
      return path ? link(label, FILE + encodeURIComponent(path)) : label
    }
    case 'text':
      return marked(part.text, source.marks)
  }
}

/** Words with the marks of the message's attachments in them: each mark a press. */
function marked(text: string, held: ReadonlySet<number> | null | undefined): string {
  if (!held) return words(text)
  return markPieces(text, held)
    .map((p) => (p.kind === 'text' ? words(p.text) : link(words(p.label.slice(1, -1)), MARK + p.n)))
    .join('')
}

function list(block: Extract<FlowBlock, { kind: 'list' }>, source: FlowSource): string {
  const loose = block.items.some((item) => item.includes('\n'))
  return block.items
    .map((item, j) => {
      const marker = block.ordered ? `${(block.start ?? 1) + j}. ` : '- '
      const pad = ' '.repeat(marker.length)
      const [first = '', ...rest] = item.split('\n').map((p) => asLine(inline(p, source)))
      return marker + first + rest.map((p) => `\n\n${pad}${p}`).join('')
    })
    .join(loose ? '\n\n' : '\n')
}

/** Headings, paragraphs and lists in a row (#947) as one Markdown text. */
export function flowMarkdown(blocks: readonly FlowBlock[], source: FlowSource): string {
  return blocks
    .map((block) => {
      if (block.kind === 'heading')
        return `${'#'.repeat(block.level)} ${inline(block.text, source)}`
      if (block.kind === 'list') return list(block, source)
      return asLine(inline(block.text, source))
    })
    .join('\n\n')
}

/**
 * The person's own message (C1-12): not Markdown — its stars and backticks are theirs — but an
 * address in it is a link, and every line break of it is kept.
 */
export function plainMarkdown(text: string): string {
  return text
    .split('\n')
    .map((line) =>
      asLine(
        parseAddresses(line)
          .map((p) =>
            p.kind === 'link'
              ? link(words(p.text), p.url)
              : words(p.kind === 'image' ? p.alt : p.text),
          )
          .join(''),
      ),
    )
    .join('\\\n')
}
