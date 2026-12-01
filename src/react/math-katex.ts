// KaTeX for the web's formulas (#1029), loaded with the first formula a page shows: a chat
// without one never downloads it. A formula KaTeX cannot read is not drawn at all — the text
// shows its source whole.
// The stylesheet's declaration must reach every app that compiles this source: an ambient
// declaration is seen only through a reference.
// eslint-disable-next-line @typescript-eslint/triple-slash-reference
/// <reference path="./katex-css.d.ts" />
import type { MathRenderer } from './markdown-math.ts'

type Katex = typeof import('katex').default

/** Drawn formulas by their LaTeX: an answer being written is rendered anew with every piece. */
const KEEP = 500

/** The renderer over a loaded KaTeX; pure — the share page calls it on the server. */
export function katexRenderer(katex: Katex): MathRenderer {
  const drawn = new Map<string, string | null>()
  return (tex, display) => {
    const key = `${display ? 'd' : 'i'}${tex}`
    const known = drawn.get(key)
    if (known !== undefined) return known
    let html: string | null
    try {
      html = katex.renderToString(tex, {
        displayMode: display,
        throwOnError: true,
        strict: 'ignore',
        trust: false,
        maxSize: 40,
        maxExpand: 500,
      })
    } catch {
      html = null
    }
    if (drawn.size >= KEEP) drawn.clear()
    drawn.set(key, html)
    return html
  }
}

let renderer: MathRenderer | null = null
let loading: Promise<MathRenderer> | null = null

/** The renderer if KaTeX is here already. */
export const loadedMath = (): MathRenderer | null => renderer

/** Brings KaTeX and its styles; a failed download may be tried again by the next formula. */
export function loadMath(): Promise<MathRenderer> {
  loading ??= Promise.all([import('katex'), import('katex/dist/katex.min.css')]).then(
    ([katex]) => (renderer = katexRenderer(katex.default)),
    (reason: unknown) => {
      loading = null
      throw reason
    },
  )
  return loading
}
