// Formulas in the chat's Markdown (#1029). What a formula is — the delimiters, the dollar sign
// of a price, a formula still being written — is decided by `shared/math.ts`, as on the phone;
// here are only markdown-it's two rules that ask it, placed before Markdown's own escapes (which
// would eat the backslash of `\[`), and what each formula becomes on the page:
//   span.ui-math[data-md-math]                      a formula inside a line
//   div|span.ui-math.ui-math--display[data-md-math] one set apart: a box that scrolls by itself
//   ….ui-math--source                               its source as written: not drawn (yet)
// `data-md-math` is the source, delimiters and all: what a copy of the text takes.
import type MarkdownIt from 'markdown-it'
import { mathAt, mathBlockAt, openMathAt } from '../shared/math.ts'

/** Draws a formula as HTML; null — it cannot be drawn, its source is shown. */
export type MathRenderer = (tex: string, display: boolean) => string | null

const BACKSLASH = 0x5c
const DOLLAR = 0x24

/**
 * `mathOf(env)` — the renderer of this render, if it has one; `'typed'` — the text is shown as
 * typed (#1038, the person's own message): a formula is found all the same, or Markdown would eat
 * its backslashes, and comes out as its source — plain text, nothing drawn or marked.
 */
export function mathRules(
  md: MarkdownIt,
  mathOf: (env: unknown) => MathRenderer | 'typed' | undefined,
) {
  const esc = (text: string): string => md.utils.escapeHtml(text)
  const html = (
    tag: 'div' | 'span',
    source: string,
    drawn: string | null,
    display: boolean,
  ): string => {
    const classes = ['ui-math', display && 'ui-math--display', drawn === null && 'ui-math--source']
    const focus = display ? ' tabindex="0"' : ''
    return `<${tag} class="${classes.filter(Boolean).join(' ')}" data-md-math="${esc(source)}"${focus}>${drawn ?? esc(source)}</${tag}>`
  }

  md.block.ruler.before(
    'fence',
    'math_block',
    (state, startLine, endLine, silent) => {
      if (state.sCount[startLine]! - state.blkIndent >= 4) return false
      const line = (n: number): string | null | undefined => {
        if (n >= state.lineMax) return undefined
        if (n >= endLine) return null
        if (state.isEmpty(n)) return ''
        if (n > startLine && state.sCount[n]! < state.blkIndent) return null
        return state.src.slice(state.bMarks[n]! + state.tShift[n]!, state.eMarks[n])
      }
      const block = mathBlockAt(line, startLine)
      if (!block) return false
      if (silent) return true
      const token = state.push('math_block', 'div', 0)
      token.block = true
      token.content = block.tex
      token.markup = block.source
      token.meta = { open: block.open === true }
      token.map = [startLine, block.next]
      state.line = block.next
      return true
    },
    { alt: ['paragraph', 'reference', 'blockquote', 'list'] },
  )

  md.inline.ruler.before('escape', 'math_inline', (state, silent) => {
    const code = state.src.charCodeAt(state.pos)
    if (code !== BACKSLASH && code !== DOLLAR) return false
    const span = mathAt(state.src, state.pos, state.posMax)
    if (span) {
      if (!silent) {
        const token = state.push('math_inline', 'span', 0)
        token.content = span.tex
        token.markup = state.src.slice(state.pos, span.end)
        token.meta = { display: span.display }
      }
      state.pos = span.end
      return true
    }
    // Still being written: the rest of the paragraph is its source, shown as it is.
    if (!openMathAt(state.src, state.pos, state.posMax)) return false
    if (!silent) {
      const token = state.push('math_source', 'span', 0)
      token.content = state.src.slice(state.pos, state.posMax)
    }
    state.pos = state.posMax
    return true
  })

  const typed = (source: string): string => esc(source).replace(/\n/g, '<br>\n')
  md.renderer.rules.math_block = (tokens, idx, _options, env) => {
    const token = tokens[idx]!
    const math = mathOf(env)
    if (math === 'typed') return `<p>${typed(token.markup)}</p>\n`
    const open = (token.meta as { open: boolean }).open
    const drawn = open ? null : (math?.(token.content, true) ?? null)
    return `${html('div', token.markup, drawn, true)}\n`
  }
  md.renderer.rules.math_inline = (tokens, idx, _options, env) => {
    const token = tokens[idx]!
    const math = mathOf(env)
    if (math === 'typed') return typed(token.markup)
    const display = (token.meta as { display: boolean }).display
    return html('span', token.markup, math?.(token.content, display) ?? null, display)
  }
  md.renderer.rules.math_source = (tokens, idx, _options, env) =>
    mathOf(env) === 'typed'
      ? typed(tokens[idx]!.content)
      : html('span', tokens[idx]!.content, null, false)
}
