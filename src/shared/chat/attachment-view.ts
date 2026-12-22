// Opening an attachment (#1201): a press on its chip or on its mark in the text shows it — a
// picture large, a text whole, any other file by its name and size. In the box being written a
// folded text can be expanded back into the words, where its mark stands. Pure.

import { findMarks } from './attachment-marks.ts'

/** How an attachment is shown when opened. */
export type AttachmentView = 'picture' | 'text' | 'file'

/** What an opened attachment shows. `loading` — its bytes are on their way. */
export type AttachmentShown =
  | { view: 'picture'; src: string }
  | { view: 'text'; text: string }
  | { view: 'file'; size?: string; note?: string }
  | { view: 'loading' }

// Types that are text inside, though not `text/*`.
const TEXT_TYPE =
  /^application\/(json|ld\+json|xml|x-yaml|yaml|toml|x-toml|javascript|x-javascript|typescript|x-sh|x-shellscript|sql|x-sql|csv|x-ndjson|graphql|x-httpd-php|x-python)\b|\+(json|xml)\b/

// Names that say text when the type says only bytes.
const TEXT_NAME =
  /\.(txt|md|markdown|rst|log|csv|tsv|json|jsonc|ndjson|ya?ml|toml|ini|cfg|conf|env|xml|html?|css|scss|less|svg|js|mjs|cjs|jsx|ts|mts|cts|tsx|vue|svelte|py|rb|go|rs|java|kt|kts|swift|c|h|cc|cpp|hpp|cs|php|pl|lua|r|scala|sh|bash|zsh|fish|ps1|bat|sql|graphql|gql|proto|tf|gradle|properties|diff|patch|tex|srt|vtt)$|(^|\/)(Dockerfile|Makefile|README|LICENSE|\.gitignore|\.editorconfig)$/i

export function viewOf(mime: string | undefined, name: string): AttachmentView {
  const type = (mime ?? '').split(';', 1)[0]!.trim().toLowerCase()
  if (type.startsWith('image/')) return 'picture'
  if (type.startsWith('text/') || TEXT_TYPE.test(type)) return 'text'
  return TEXT_NAME.test(name) ? 'text' : 'file'
}

/**
 * The attachment whose mark a press landed inside, at text offset `at`: one held by an attachment
 * (`held`). The caret put at either edge of a mark is beside it — that is typing, not a press on it.
 */
export function markUnder(text: string, at: number, held: ReadonlySet<number>): number | null {
  const hit = findMarks(text).find((m) => held.has(m.n) && m.start < at && at < m.end)
  return hit ? hit.n : null
}

/**
 * The words with attachment `n`'s text in place of its mark; the caret after that text. A mark
 * the person erased leaves the text to go at the end, a blank line after their words.
 */
export function expandMark(
  text: string,
  n: number,
  content: string,
): { text: string; caret: number } {
  const mark = findMarks(text).find((m) => m.n === n)
  if (mark)
    return {
      text: text.slice(0, mark.start) + content + text.slice(mark.end),
      caret: mark.start + content.length,
    }
  const joined = text ? `${text}\n\n${content}` : content
  return { text: joined, caret: joined.length }
}
