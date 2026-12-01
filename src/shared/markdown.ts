/*
  The subset of Markdown the native screens render (#629): headings, paragraphs, lists, fenced
  code, quotes and tables — what a report, an answer or a knowledge entry is made of. Pure: no React.
*/
import { mathBlockAt, splitMath } from './math.ts'

export type Block =
  | { kind: 'heading'; level: 1 | 2 | 3; text: string }
  /** `indent` — it goes on inside a list item, under a formula that cut the item (#1038). */
  | { kind: 'paragraph'; text: string; indent?: true }
  /** `start` — the first item's number when it is not 1 (#954). */
  | { kind: 'list'; ordered: boolean; start?: number; items: string[] }
  /** `open` — the fence was not closed: the text ended inside it (an answer still being written). */
  | { kind: 'code'; language?: string; code: string; open?: true }
  | { kind: 'quote'; text: string }
  | { kind: 'table'; header: string[]; rows: string[][] }
  /** A thematic break (#948): `---`, `***`, `___`, spaced or not. */
  | { kind: 'rule' }
  /**
   * A formula set apart (#1029): its LaTeX and the source it was written as. `open` — the text
   * ended before the formula did (an answer still being written): it is shown as its source.
   */
  /** `indent` — it stands inside a list item (#1038). */
  | { kind: 'math'; tex: string; source: string; open?: true; indent?: true }
  /** A picture on its own line (#1047): a file of the machine (`src` as written) or a web address. */
  | { kind: 'image'; alt: string; src: string }

/** The lengths of a cell's lines as they read: no marks, a link by its words (#977). */
const visibleLines = (cell: string): number[] =>
  parseInline(cell)
    .map((part) => (part.kind === 'image' ? part.alt : part.text))
    .join('')
    .split('\n')
    .map((line) => line.length)

/**
 * One width per column, so the rows line up: the longest cell's length decides, within bounds
 * (a cell past the cap wraps). Characters stand in for pixels at the body font size.
 */
export function columnWidths(
  rows: readonly (readonly string[])[],
  perChar = 9,
  pad = 24,
): number[] {
  const n = Math.max(0, ...rows.map((r) => r.length))
  return Array.from({ length: n }, (_, c) => {
    const longest = Math.max(0, ...rows.flatMap((r) => visibleLines(r[c] ?? '')))
    return Math.min(220, Math.max(72, longest * perChar + pad))
  })
}

/** Stands in for `\|` while a row splits on its pipes; Markdown text never holds it. */
const ESCAPED_PIPE = '\u0000'
/** A row's cells (#977): `\|` is a pipe inside a cell, `<br>` a line break in it. */
const cells = (line: string): string[] =>
  line
    .trim()
    .replace(/\\\|/g, ESCAPED_PIPE)
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) =>
      c
        .trim()
        .split(ESCAPED_PIPE)
        .join('|')
        .replace(/<br\s*\/?>/gi, '\n'),
    )
/** The alignment row under the header: one `:?-+:?` per header column (GFM). */
const isAlignRow = (line: string | undefined, columns: number): boolean =>
  line !== undefined &&
  /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(line) &&
  cells(line).length === columns

/** Three or more of one of - * _ alone on a line, spaces between allowed. */
const RULE = /^ {0,3}([-*_])( *\1){2,} *$/

/** `math: false` — formulas are not looked for (#1038): the person's own text is shown as typed. */
export interface MarkdownRead {
  math?: boolean
}

export function parseMarkdown(source: string, { math = true }: MarkdownRead = {}): Block[] {
  const mathAt = (i: number) => (math ? mathBlockAt((n) => lines[n], i) : null)
  const blocks: Block[] = []
  const lines = source.replace(/\r\n/g, '\n').split('\n')
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (line.trim() === '') {
      i += 1
      continue
    }
    // A fence of three or more backticks, closed by a run at least as long — so a ````markdown
    // fence can quote Markdown with its own ``` fences inside. Its info string has no backtick.
    const fence = /^(`{3,})([^`]*)$/.exec(line)
    if (fence) {
      const close = new RegExp(`^\`{${fence[1].length},}\\s*$`)
      const code: string[] = []
      i += 1
      while (i < lines.length && !close.test(lines[i])) code.push(lines[i++])
      const open = i >= lines.length
      i += 1
      blocks.push({
        kind: 'code',
        language: fence[2].trim().split(/\s+/)[0] || undefined,
        code: code.join('\n'),
        ...(open ? { open: true as const } : {}),
      })
      continue
    }
    // A formula on lines of its own (#1029): whatever Markdown its lines resemble, they are its.
    const formula = mathAt(i)
    if (formula) {
      blocks.push({
        kind: 'math',
        tex: formula.tex,
        source: formula.source,
        ...(formula.open ? { open: true as const } : {}),
      })
      i = formula.next
      continue
    }
    // A GFM table: a pipe row, then the alignment row; rows run until a line without a pipe.
    if (line.includes('|') && isAlignRow(lines[i + 1], cells(line).length)) {
      const header = cells(line)
      i += 2
      const rows: string[][] = []
      while (i < lines.length && lines[i].includes('|') && lines[i].trim() !== '') {
        const row = cells(lines[i++])
        rows.push(header.map((_, c) => row[c] ?? ''))
      }
      blocks.push({ kind: 'table', header, rows })
      continue
    }
    // Before the list: «- - -» is a rule, not an item.
    if (RULE.test(line)) {
      blocks.push({ kind: 'rule' })
      i += 1
      continue
    }
    const heading = /^(#{1,3})\s+(.*)$/.exec(line)
    if (heading) {
      blocks.push({ kind: 'heading', level: heading[1].length as 1 | 2 | 3, text: heading[2] })
      i += 1
      continue
    }
    if (/^>\s?/.test(line)) {
      const quote: string[] = []
      while (i < lines.length && /^>\s?/.test(lines[i])) quote.push(lines[i++].replace(/^>\s?/, ''))
      blocks.push({ kind: 'quote', text: quote.join(' ') })
      continue
    }
    if (ITEM.test(line)) {
      const list = readList(lines, i)
      blocks.push(...(math && list.block.kind === 'list' ? listBlocks(list.block) : [list.block]))
      i = list.next
      continue
    }
    // A paragraph takes its first line whatever it looks like: no branch above claimed it, so
    // leaving it would read the same line again forever.
    const paragraph: string[] = [lines[i++].trim()]
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !startsBlock(lines[i]) &&
      !ITEM.test(lines[i]) &&
      !mathAt(i)
    )
      paragraph.push(lines[i++].trim())
    const text = paragraph.join(' ')
    const pictures = picturesOnly(text, (part) =>
      math ? paragraphBlocks(part) : [{ kind: 'paragraph' as const, text: part }],
    )
    if (pictures) blocks.push(...pictures)
    else blocks.push(...(math ? paragraphBlocks(text) : [{ kind: 'paragraph' as const, text }]))
  }
  return blocks
}

/**
 * A text cut at each formula set apart inside it (`\\[ … \\]`, `$$ … $$`), in order (#1038): the
 * text before, the formula, the text after. A formula inside a line stays in its text.
 */
export function splitDisplay(
  text: string,
): ({ kind: 'text'; text: string } | { kind: 'math'; tex: string; source: string })[] {
  const out: ReturnType<typeof splitDisplay> = []
  let run = ''
  const end = (): void => {
    if (run.trim()) out.push({ kind: 'text', text: run.trim() })
    run = ''
  }
  for (const p of splitMath(text)) {
    if (p.kind === 'math' && p.display) {
      end()
      out.push({ kind: 'math', tex: p.tex, source: p.source })
    } else run += p.kind === 'math' ? p.source : p.text
  }
  end()
  return out
}

/** A paragraph — each formula set apart inside it a block of its own. */
function paragraphBlocks(text: string): Block[] {
  const parts = splitDisplay(text)
  if (!parts.some((p) => p.kind === 'math')) return [{ kind: 'paragraph', text }]
  return parts.map((p): Block =>
    p.kind === 'math'
      ? { kind: 'math', tex: p.tex, source: p.source }
      : { kind: 'paragraph', text: p.text },
  )
}

/**
 * A list — cut around each formula set apart inside an item (#1038): the items up to it (its own
 * item ending at the text before it), the formula as a block inside the item's indent, what the
 * item says after it, then the list again from the next number. A picture as tall as such a
 * formula cannot stand in a line of text: the line does not grow, and it overprints what is around.
 */
function listBlocks(list: Extract<Block, { kind: 'list' }>): Block[] {
  if (!list.items.some((item) => splitDisplay(item).some((p) => p.kind === 'math'))) return [list]
  const out: Block[] = []
  let items: string[] = []
  let first = list.start ?? 1
  const end = (next: number): void => {
    if (items.length > 0)
      out.push({
        kind: 'list',
        ordered: list.ordered,
        ...(list.ordered && first !== 1 ? { start: first } : {}),
        items,
      })
    items = []
    first = next
  }
  list.items.forEach((item, n) => {
    const number = (list.start ?? 1) + n
    const parts = splitDisplay(item)
    if (!parts.some((p) => p.kind === 'math')) {
      items.push(item)
      return
    }
    // The item's marker stands with its first text, or alone when the formula opens the item.
    items.push(parts[0]?.kind === 'text' ? parts[0].text : '')
    end(number + 1)
    for (const p of parts.slice(parts[0]?.kind === 'text' ? 1 : 0))
      out.push(
        p.kind === 'math'
          ? { kind: 'math', tex: p.tex, source: p.source, indent: true }
          : { kind: 'paragraph', text: p.text, indent: true },
      )
  })
  end(0)
  return out
}

const ITEM = /^(\s*)([-*]|\d+\.)\s+(.*)$/
/** A line that opens a block of its own, so it cannot continue a paragraph. */
const startsBlock = (line: string): boolean => RULE.test(line) || /^(#{1,3}\s|```|>)/.test(line)
const isOrdered = (marker: string): boolean => /\d/.test(marker)

/**
 * A list from line `i` (#954): blank lines between items and paragraphs indented under an item
 * stay in the list — an item's paragraphs join with a line break; a line right under an item
 * continues it. An indented item is flattened into the list; a top-level item of the other kind
 * ends it. An ordered list keeps its first number.
 */
function readList(lines: readonly string[], i: number): { block: Block; next: number } {
  const first = ITEM.exec(lines[i])
  const ordered = isOrdered(first?.[2] ?? '')
  const start = ordered ? Number.parseInt(first?.[2] ?? '1', 10) : 1
  const items: string[] = []
  let done: string[] = []
  let paragraph: string[] = []
  const endParagraph = (): void => {
    if (paragraph.length > 0) done = [...done, paragraph.join(' ')]
    paragraph = []
  }
  const endItem = (): void => {
    endParagraph()
    if (done.length > 0) items.push(done.join('\n'))
    done = []
  }
  const belongs = (m: RegExpExecArray): boolean => m[1].length >= 2 || isOrdered(m[2]) === ordered
  while (i < lines.length) {
    const line = lines[i]
    const item = ITEM.exec(line)
    if (item) {
      if (!belongs(item)) break
      endItem()
      paragraph = [item[3]]
      i += 1
      continue
    }
    if (line.trim() === '') {
      let j = i
      while (j < lines.length && lines[j].trim() === '') j += 1
      const next = lines[j] ?? ''
      const nextItem = ITEM.exec(next)
      const indented = /^\s{2,}\S/.test(next) && !/^\s*```/.test(next)
      if (nextItem ? !belongs(nextItem) : !indented) break
      if (!nextItem) endParagraph()
      i = j
      continue
    }
    if (startsBlock(line)) break
    paragraph.push(line.trim())
    i += 1
  }
  endItem()
  return { block: { kind: 'list', ordered, ...(start !== 1 ? { start } : {}), items }, next: i }
}

/**
 * A piece of running text: plain, **bold**, *italic*, ~~struck~~, `code`, a link, or a formula
 * (#1029: `text` is its LaTeX, `source` what was written, delimiters and all).
 */
export type Inline =
  | { kind: 'text' | 'bold' | 'italic' | 'strike' | 'code'; text: string }
  /** `file` — the address has no scheme (#1048): it names a file, opened only where it exists. */
  | { kind: 'link'; text: string; url: string; file?: true }
  /** A picture inside running text (#1047): shown by its name there; alone on a line, a block. */
  | { kind: 'image'; alt: string; src: string }
  | { kind: 'math'; text: string; display: boolean; source: string }

// A link is a web or mail address, or a heading of the same text (`#anchor`, #1001): what a model
// wrote must never open another app's scheme.
const URL = String.raw`(?:https?:\/\/|mailto:|#)[^\s<>()\]]+`
/** An address with no scheme of its own (#1048): a file's path. */
const PATH = String.raw`(?![a-zA-Z][a-zA-Z0-9+.-]*:)[^\s<>()]+`
/** A picture's source (#1047): a web page or a file — never another app's scheme. */
const SRC = String.raw`(?:https:\/\/[^\s<>()]+|${PATH})`
/** Emphasis by `mark`: no space just inside the marks, no mark in the text. */
const emphasis = (mark: string, one: string): string =>
  String.raw`${mark}[^\s${one}](?:[^${one}\n]*[^\s${one}])?${mark}`
const INLINE = new RegExp(
  [
    String.raw`\*\*[^*]+\*\*`,
    emphasis('__', '_'),
    '`[^`]+`',
    emphasis('~~', '~'),
    emphasis(String.raw`\*`, '*'),
    emphasis('_', '_'),
    String.raw`!\[[^\]\n]*\]\(${SRC}\)`,
    String.raw`\[[^\]\n]+\]\((?:${URL}|${PATH})\)`,
    String.raw`https?:\/\/[^\s<>()\]]*[^\s<>()\].,;:!?'"»]`,
  ].join('|'),
  'g',
)
const NAMED = new RegExp(String.raw`^\[([^\]\n]+)\]\((${URL})\)$`)
const FILE_LINK = new RegExp(String.raw`^\[([^\]\n]+)\]\((${PATH})\)$`)
const PICTURE = new RegExp(String.raw`^!\[([^\]\n]*)\]\((${SRC})\)$`)

/**
 * A paragraph with pictures (#1047): its words and its pictures in order, a picture a block of its
 * own; null — it has none.
 */
function picturesOnly(text: string, toBlocks: (part: string) => Block[]): Block[] | null {
  const re = new RegExp(String.raw`!\[([^\]\n]*)\]\((${SRC})\)`, 'g')
  const found = [...text.matchAll(re)]
  if (!found.length) return null
  const out: Block[] = []
  let at = 0
  const words = (to: number) => {
    const part = text.slice(at, to).trim()
    if (part) out.push(...toBlocks(part))
  }
  for (const m of found) {
    words(m.index)
    out.push({ kind: 'image', alt: m[1]!, src: m[2]! })
    at = m.index + m[0].length
  }
  words(text.length)
  return out
}

const BARE = new RegExp(String.raw`(https?:\/\/[^\s<>()\]]*[^\s<>()\].,;:!?'"»])`, 'g')

/**
 * Plain text with its web addresses found (C1-12): the person's own message is not Markdown —
 * its stars and backticks are theirs — but an address in it is a link, as in the answer.
 */
export function parseAddresses(text: string): Inline[] {
  return text
    .split(BARE)
    .filter(Boolean)
    .map((part): Inline =>
      /^https?:\/\//.test(part)
        ? { kind: 'link', text: part, url: part }
        : { kind: 'text', text: part },
    )
}

/**
 * A letter or a digit: a `_` or `*` beside one is inside a word (`snake_case`, `2*3*4`), and so
 * is one beside its own kind (`my__dunder__name`).
 */
const WORD = /[0-9A-Za-z\u00C0-\u024F\u0370-\u03FF\u0400-\u04FF]/

/** One piece of markup as what it means; `null` — its marks only look like markup. */
function piece(part: string, before: string, after: string): Inline | null {
  if (part.startsWith('**') && part.endsWith('**') && part.length > 4)
    return { kind: 'bold', text: part.slice(2, -2) }
  if (part.startsWith('`')) return { kind: 'code', text: part.slice(1, -1) }
  const picture = PICTURE.exec(part)
  if (picture) return { kind: 'image', alt: picture[1]!, src: picture[2]! }
  const named = NAMED.exec(part)
  if (named) return { kind: 'link', text: named[1]!, url: named[2]! }
  const file = FILE_LINK.exec(part)
  if (file) return { kind: 'link', text: file[1]!, url: file[2]!, file: true }
  if (/^https?:\/\//.test(part)) return { kind: 'link', text: part, url: part }
  if (part.startsWith('~~')) return { kind: 'strike', text: part.slice(2, -2) }
  const mark = part[0]!
  if (WORD.test(before) || WORD.test(after) || before === mark || after === mark) return null
  if (part.startsWith('__')) return { kind: 'bold', text: part.slice(2, -2) }
  return { kind: 'italic', text: part.slice(1, -1) }
}

/**
 * Running text as pieces: **bold**, *italic*, ~~struck~~, `code`, `[a link](https://…)` and a
 * bare address (#977: `_` and `*` emphasis as GFM writes it). Formulas are found first (#1029):
 * a `_` or `*` inside one is LaTeX, never emphasis.
 */
export function parseInline(text: string, { math = true }: MarkdownRead = {}): Inline[] {
  if (!math) return parseMarkup(text)
  return splitMath(text).flatMap((p): Inline[] =>
    p.kind === 'math'
      ? [{ kind: 'math', text: p.tex, display: p.display, source: p.source }]
      : parseMarkup(p.text),
  )
}

function parseMarkup(text: string): Inline[] {
  const out: Inline[] = []
  const re = new RegExp(INLINE.source, 'g')
  let at = 0
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const found = piece(m[0], text[m.index - 1] ?? '', text[m.index + m[0].length] ?? '')
    if (!found) {
      // Only looks like markup: its first mark is text, and the search goes on right after it.
      re.lastIndex = m.index + 1
      continue
    }
    if (m.index > at) out.push({ kind: 'text', text: text.slice(at, m.index) })
    out.push(found)
    at = m.index + m[0].length
  }
  if (at < text.length) out.push({ kind: 'text', text: text.slice(at) })
  return out
}

/**
 * A heading's anchor as GitHub makes it (#1001): lower case, marks and punctuation gone, each
 * space a hyphen — letters of any alphabet kept, so «2. Рынок: итог» is `2-рынок-итог`.
 */
export function headingSlug(text: string): string {
  return text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, '')
    .trim()
    .replace(/\s/g, '-')
}

/** The anchors of a text's headings in order; a repeated one gets `-1`, `-2` as on GitHub. */
export function headingAnchors(headings: readonly string[]): string[] {
  const seen = new Map<string, number>()
  return headings.map((text) => {
    const slug = headingSlug(text)
    const n = seen.get(slug) ?? 0
    seen.set(slug, n + 1)
    return n ? `${slug}-${n}` : slug
  })
}
