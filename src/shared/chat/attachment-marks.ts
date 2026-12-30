// Marks of attachments in a message's text (#1146): a picture, a file or a folded block of text
// stands in the words where it was put — «[Картинка 1]», «[Файл 2: report.pdf]», «[Текст 3: 120
// строк]» — numbered from 1 in each message, one count for every kind. The same mark is on the
// attachment's chip, in the sent message and in what the model reads, so «on picture 2» always
// points at one thing. A mark is found in either language: a chat outlives a switch of locale.

import type { Locale } from '../locale.ts'
import { pluralForm, type PluralForm } from './plural.ts'

/** `quote` — a piece of an answer quoted into the message (the desktop window). */
export type MarkKind = 'image' | 'file' | 'text' | 'quote'

/** What a mark says: its kind and number, a file's name, a text block's length in lines. */
export type MarkFacts =
  | { kind: 'image'; n: number }
  | { kind: 'file'; n: number; name: string }
  | { kind: 'text' | 'quote'; n: number; lines: number }

const KIND_WORD: Record<Locale, Record<MarkKind, string>> = {
  ru: { image: 'Картинка', file: 'Файл', text: 'Текст', quote: 'Цитата' },
  en: { image: 'Image', file: 'File', text: 'Text', quote: 'Quote' },
}

const LINES: Record<Locale, Partial<Record<PluralForm, string>>> = {
  ru: { one: 'строка', few: 'строки', many: 'строк' },
  en: { one: 'line', other: 'lines' },
}

/** «120 строк», «1 line»: a text block's length. */
export const linesLabel = (n: number, locale: Locale): string =>
  `${n} ${LINES[locale][pluralForm(n, locale)]}`

/** A name inside a mark: one line, no bracket that would end the mark early. */
const inMark = (name: string): string => name.replace(/\]/g, ')').replace(/\s+/g, ' ').trim()

/** The mark as it stands in the text: «[Картинка 1]», «[Файл 2: a.pdf]», «[Text 3: 40 lines]». */
export function markLabel(facts: MarkFacts, locale: Locale): string {
  const head = `${KIND_WORD[locale][facts.kind]} ${facts.n}`
  if (facts.kind === 'file') return `[${head}: ${inMark(facts.name)}]`
  if (facts.kind === 'text' || facts.kind === 'quote')
    return `[${head}: ${linesLabel(facts.lines, locale)}]`
  return `[${head}]`
}

const KIND_OF: Record<string, MarkKind> = Object.fromEntries(
  Object.values(KIND_WORD).flatMap((words) =>
    (Object.keys(words) as MarkKind[]).map((kind) => [words[kind], kind]),
  ),
)

// «[Word N]» or «[Word N: detail]», never followed by «(» — that is a Markdown link.
const MARK = new RegExp(
  String.raw`\[(${Object.keys(KIND_OF).join('|')}) (\d{1,3})(?:: ([^\]\n]{1,200}))?\](?!\()`,
  'g',
)

export interface MarkSpan {
  start: number
  end: number
  n: number
  kind: MarkKind
  label: string
  /** What follows the number: a file's name, a text block's length. */
  detail?: string
}

/** The marks of a text in order, with their places. */
export function findMarks(text: string): MarkSpan[] {
  return [...text.matchAll(MARK)].map((m) => ({
    start: m.index,
    end: m.index + m[0].length,
    n: Number(m[2]),
    kind: KIND_OF[m[1]!]!,
    label: m[0],
    ...(m[3] ? { detail: m[3] } : {}),
  }))
}

/** The mark that starts exactly at `at`, if one does (a Markdown reader walks the text itself). */
export function markAt(text: string, at: number): MarkSpan | null {
  if (text[at] !== '[') return null
  const sticky = new RegExp(MARK.source, 'y')
  sticky.lastIndex = at
  const m = sticky.exec(text)
  if (!m) return null
  return {
    start: at,
    end: at + m[0].length,
    n: Number(m[2]),
    kind: KIND_OF[m[1]!]!,
    label: m[0],
    ...(m[3] ? { detail: m[3] } : {}),
  }
}

export type MarkPiece =
  | { kind: 'text'; text: string }
  | { kind: 'mark'; n: number; mark: MarkKind; label: string; detail?: string }

/**
 * A sent message's text as words and marks, in order. Only a mark whose number an attachment
 * holds (`held`) is a mark: «[Картинка 9]» typed by hand stays words.
 */
export function markPieces(text: string, held: ReadonlySet<number>): MarkPiece[] {
  const out: MarkPiece[] = []
  let at = 0
  const words = (to: number) => {
    if (to <= at) return
    const last = out[out.length - 1]
    const part = text.slice(at, to)
    if (last?.kind === 'text') last.text += part
    else out.push({ kind: 'text', text: part })
  }
  for (const mark of findMarks(text)) {
    if (!held.has(mark.n)) continue
    words(mark.start)
    out.push({
      kind: 'mark',
      n: mark.n,
      mark: mark.kind,
      label: mark.label,
      ...(mark.detail ? { detail: mark.detail } : {}),
    })
    at = mark.end
  }
  words(text.length)
  return out
}

/** A piece of a phone's text field; `leads` — a paragraph begins with it. */
export type FieldPiece = MarkPiece & { leads: boolean }

/**
 * A draft's pieces for a phone's text field (#1309): the words that follow a mark are cut where the
 * next paragraph begins, so a piece that starts inside a paragraph never runs into another one.
 */
export function fieldPieces(text: string, held: ReadonlySet<number>): FieldPiece[] {
  let begins = true
  return markPieces(text, held).flatMap((piece): FieldPiece[] => {
    const leads = begins
    if (piece.kind === 'mark') {
      begins = false
      return [{ ...piece, leads }]
    }
    begins = piece.text.endsWith('\n')
    const cut = leads ? 0 : piece.text.indexOf('\n') + 1
    if (cut === 0 || cut === piece.text.length) return [{ ...piece, leads }]
    return [
      { kind: 'text', text: piece.text.slice(0, cut), leads },
      { kind: 'text', text: piece.text.slice(cut), leads: true },
    ]
  })
}

/** The lowest number no attachment of the message holds. */
export function nextMarkNumber(held: readonly number[]): number {
  let n = 1
  while (held.includes(n)) n++
  return n
}

/** The mark put at the caret, a space between it and any word it would touch; the caret after it. */
export function insertMark(
  text: string,
  caret: number,
  label: string,
): { text: string; caret: number } {
  const before = text.slice(0, caret)
  const after = text.slice(caret)
  const lead = before && !/\s$/.test(before) ? ' ' : ''
  const tail = /^\s/.test(after) ? '' : ' '
  const put = `${lead}${label}${tail}`
  return { text: before + put + after, caret: caret + put.length }
}

/** The text without the mark of attachment `n`, and without one space beside it. */
export function dropMark(text: string, n: number): string {
  const mark = findMarks(text).find((m) => m.n === n)
  if (!mark) return text
  let { start, end } = mark
  if (text[end] === ' ') end++
  else if (text[start - 1] === ' ') start--
  return text.slice(0, start) + text.slice(end)
}

/** When a paste folds into a «[Текст N]» block: from this many lines, or past this many characters. */
export interface PasteFold {
  lines: number
  chars: number
}

/** The default: three lines or more than 150 characters, as the console and the window had (#459). */
export const PASTE_FOLD: PasteFold = { lines: 3, chars: 150 }

export const lineCount = (text: string): number => (text.match(/\n/g)?.length ?? 0) + 1

/** A pasted text that stands in the message as a «[Текст N]» block rather than as words. */
export function foldsPaste(text: string, fold: PasteFold = PASTE_FOLD): boolean {
  return lineCount(text) >= fold.lines || text.length > fold.chars
}

/** A sent file's mark (#1146): its mention, when that is a whole mark; an @-mention is not one. */
export function fileMark(mention: unknown): MarkSpan | null {
  const text = (mention as { text?: unknown } | null | undefined)?.text
  if (typeof text !== 'string') return null
  const mark = markAt(text, 0)
  return mark && mark.end === text.length ? mark : null
}

/** The attachments of a draft whose marks the text lost: their mark was erased, so they go too. */
export function lostMarks(text: string, held: readonly { id: string; mark?: number }[]): string[] {
  const seen = new Set(findMarks(text).map((m) => m.n))
  return held.filter((a) => a.mark !== undefined && !seen.has(a.mark)).map((a) => a.id)
}

/**
 * What one change put into the text at once, and where: the run between the common start and
 * the common end. A box that tells no paste (a phone's) learns it from here; null — only removed.
 */
export function pastedChunk(before: string, after: string): { at: number; text: string } | null {
  if (after.length < before.length) return null
  let start = 0
  while (start < before.length && before[start] === after[start]) start++
  let end = 0
  while (
    end < before.length - start &&
    before[before.length - 1 - end] === after[after.length - 1 - end]
  )
    end++
  const text = after.slice(start, after.length - end)
  return text ? { at: start, text } : null
}
