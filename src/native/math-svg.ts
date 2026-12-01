// Formulas on the phone (#1029): LaTeX → an SVG picture, by MathJax in plain JavaScript — no DOM,
// no WebView; the host app draws the picture with its SVG component. MathJax is brought with the
// first formula a screen shows. A formula it cannot read is not drawn: its source is shown whole.

/** A drawn formula: the SVG and its size in em; `depth` — how far it hangs below the baseline. */
export interface MathPicture {
  xml: string
  width: number
  height: number
  depth: number
}

/** null — the formula cannot be read. */
export type Typeset = (tex: string, display: boolean) => MathPicture | null

/** Drawn formulas by their LaTeX: an answer being written is drawn anew with every piece. */
const KEEP = 300

/** `viewBox="minX minY width height"` in 1/1000 em, the baseline at y = 0. */
const BOX = /viewBox="(-?[\d.]+) (-?[\d.]+) ([\d.]+) ([\d.]+)"/

async function build(): Promise<Typeset> {
  const [{ mathjax }, { TeX }, { SVG }, { liteAdaptor }, { RegisterHTMLHandler }] =
    await Promise.all([
      import('mathjax-full/js/mathjax.js'),
      import('mathjax-full/js/input/tex.js'),
      import('mathjax-full/js/output/svg.js'),
      import('mathjax-full/js/adaptors/liteAdaptor.js'),
      import('mathjax-full/js/handlers/html.js'),
      import('mathjax-full/js/input/tex/base/BaseConfiguration.js'),
      import('mathjax-full/js/input/tex/ams/AmsConfiguration.js'),
      import('mathjax-full/js/input/tex/newcommand/NewcommandConfiguration.js'),
      import('mathjax-full/js/input/tex/boldsymbol/BoldsymbolConfiguration.js'),
      import('mathjax-full/js/input/tex/cancel/CancelConfiguration.js'),
      import('mathjax-full/js/input/tex/color/ColorConfiguration.js'),
    ])
  const adaptor = liteAdaptor()
  RegisterHTMLHandler(adaptor)
  const page = mathjax.document('', {
    InputJax: new TeX({ packages: ['base', 'ams', 'newcommand', 'boldsymbol', 'cancel', 'color'] }),
    // Each glyph as its own path: the picture needs nothing outside itself.
    OutputJax: new SVG({ fontCache: 'none' }),
  })
  const drawn = new Map<string, MathPicture | null>()
  const draw = (tex: string, display: boolean): MathPicture | null => {
    try {
      const xml = adaptor.innerHTML(page.convert(tex, { display }) as never)
      const box = BOX.exec(xml)
      // What MathJax could not read it marks in the picture instead of throwing.
      if (!box || xml.includes('data-mml-node="merror"')) return null
      const [minY, width, height] = [Number(box[2]), Number(box[3]), Number(box[4])]
      if (!(width > 0 && height > 0)) return null
      return { xml, width: width / 1000, height: height / 1000, depth: (minY + height) / 1000 }
    } catch {
      return null
    }
  }
  return (tex, display) => {
    const key = `${display ? 'd' : 'i'}${tex}`
    const known = drawn.get(key)
    if (known !== undefined) return known
    const picture = draw(tex, display)
    if (drawn.size >= KEEP) drawn.clear()
    drawn.set(key, picture)
    return picture
  }
}

let typeset: Typeset | null = null
let loading: Promise<Typeset> | null = null

/** The renderer if MathJax is here already. */
export const loadedTypeset = (): Typeset | null => typeset

/** Brings MathJax; a failure may be tried again by the next formula. */
export function loadTypeset(): Promise<Typeset> {
  loading ??= build().then(
    (made) => (typeset = made),
    (reason: unknown) => {
      loading = null
      throw reason
    },
  )
  return loading
}
