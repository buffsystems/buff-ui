import { highlight, type TokenKind } from './highlight.ts'

/** A stretch of a file's text: plain as it is, or a token with a colour of its own. */
export type SourcePiece = string | { kind: Exclude<TokenKind, 'plain'>; text: string }

/**
 * A file's text cut for ONE selectable text: the plain stretches — line breaks with them — are
 * joined, and only what has a colour is a piece of its own. Every piece with a colour is a span
 * the phone lays out, and their cost grows much faster than their number: past `max` of them the
 * text comes back as one plain piece, so a long file opens at once instead of stalling the phone.
 */
export function sourcePieces(
  code: string,
  language: string | undefined,
  max: number,
): SourcePiece[] {
  const pieces: SourcePiece[] = []
  let plain = ''
  let coloured = 0
  const rows = highlight(code, language)
  for (let i = 0; i < rows.length; i++) {
    if (i > 0) plain += '\n'
    for (const token of rows[i]!) {
      if (token.kind === 'plain') {
        plain += token.text
        continue
      }
      if (++coloured > max) return [code]
      if (plain) pieces.push(plain)
      plain = ''
      pieces.push({ kind: token.kind, text: token.text })
    }
  }
  if (plain) pieces.push(plain)
  return pieces
}
