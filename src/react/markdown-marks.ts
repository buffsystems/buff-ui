// Marks of attachments in a sent message (#1146) as presses in its Markdown: «[Картинка 1]» is
// `button.ui-mark[data-md-mark="1"]` — the number, then the word it was written with (a file by its
// name, a text block by its length) — when the message holds attachment 1; else it stays words.
import type MarkdownIt from 'markdown-it'
import { markAt, type MarkSpan } from '../shared/chat/attachment-marks.ts'

/** What a mark is called on its press: «Картинка», «report.pdf», «Текст · 120 строк». */
export function markName(mark: MarkSpan): string {
  const word = mark.label.slice(1, mark.label.indexOf(' '))
  if (!mark.detail) return word
  return mark.kind === 'file' ? mark.detail : `${word} · ${mark.detail}`
}

export function markRules(
  md: MarkdownIt,
  heldOf: (env: unknown) => ReadonlySet<number> | undefined,
): void {
  md.inline.ruler.before('link', 'attachment_mark', (state, silent) => {
    const held = heldOf(state.env)
    if (!held) return false
    const mark = markAt(state.src, state.pos)
    if (!mark || !held.has(mark.n)) return false
    if (!silent) state.push('attachment_mark', '', 0).meta = mark
    state.pos = mark.end
    return true
  })
  md.renderer.rules.attachment_mark = (tokens, idx) => {
    const mark = tokens[idx]!.meta as MarkSpan
    const esc = md.utils.escapeHtml
    // Named by what it shows — the number, then the word (axe label-content-name-mismatch): a
    // label of its own («Картинка 1») read in another order than the eye. The space between them
    // is not drawn (a flex box) but keeps the two apart in the name.
    return (
      `<button type="button" class="ui-mark ui-mark--${mark.kind}" data-md-mark="${mark.n}">` +
      `<span class="ui-mark__n">${mark.n}</span> ${esc(markName(mark))}</button>`
    )
  }
}
