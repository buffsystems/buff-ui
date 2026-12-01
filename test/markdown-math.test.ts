// Formulas in the web's Markdown (#1029). Seen on production: `\[ … \]` lost its backslashes to
// Markdown and came out as a line «[», the formula's text, a line «]». A formula is found before
// Markdown's escapes, drawn by the renderer the page hands over, and shown as its whole source
// when it is not drawn.
import katex from 'katex'
import { describe, expect, it, test } from 'vitest'
import { markdownHtml } from '../src/react/markdown-html.ts'
import { katexRenderer } from '../src/react/math-katex.ts'

const words = { copy: 'Copy', wrap: 'Wrap lines', table: 'Table', code: 'Code' }
/** Stands for a renderer: shows what it was asked to draw. */
const math = (tex: string, display: boolean): string => `<i>${display ? 'D' : 'I'}:${tex}</i>`
const html = (src: string) => markdownHtml(src, { words, math })
const plain = (src: string) => markdownHtml(src, { words })

describe('what is a formula', () => {
  it('the answer of the issue: a formula on its own lines, one inside a line', () => {
    const out = html(
      'Число решений \\(x_1+\\dots+x_4=12\\):\n\\[\nx_1+x_2+x_3+x_4 \\le 5.\n\\]\nИтого $\\binom{15}{3}$.',
    )
    expect(out).toContain('<i>I:x_1+\\dots+x_4=12</i>')
    expect(out).toContain('<i>D:x_1+x_2+x_3+x_4 \\le 5.</i>')
    expect(out).toContain('<i>I:\\binom{15}{3}</i>')
    expect(out).not.toMatch(/<p>\[|\]<\/p>/)
  })

  it('carries its source, delimiters and all, for a copy', () => {
    expect(html('\\(a<b\\)')).toBe(
      '<p><span class="ui-math" data-md-math="\\(a&lt;b\\)"><i>I:a<b</i></span></p>\n',
    )
    expect(html('$$\na\n$$')).toBe(
      '<div class="ui-math ui-math--display" data-md-math="$$\na\n$$" tabindex="0"><i>D:a</i></div>\n',
    )
  })

  it('one set apart inside a paragraph is a box of its own there', () => {
    expect(html('Итак \\[ a \\] и далее')).toBe(
      '<p>Итак <span class="ui-math ui-math--display" data-md-math="\\[ a \\]" tabindex="0"><i>D:a</i></span> и далее</p>\n',
    )
  })

  it('lines of a formula are never a list, a heading or a quote', () => {
    const out = html('Вот:\n\\[\na\n- b\n# c\n> d\n\\]\nДальше')
    expect(out).toContain('<i>D:a\n- b\n# c\n&gt; d</i>'.replace('&gt;', '>'))
    expect(out).not.toMatch(/<ul>|<h1|<blockquote>/)
    expect(out).toContain('<p>Дальше</p>')
  })

  it('stands in a list item, a quote and a table cell', () => {
    expect(html('- шаров \\(n\\)\n\n  \\[\n  k\n  \\]\n- далее')).toMatch(
      /<li>[\s\S]*<i>I:n<\/i>[\s\S]*<i>D:k<\/i>[\s\S]*<\/li>\s*<li>/,
    )
    expect(html('> $$\n> q\n> $$')).toMatch(/<blockquote>\s*<div class="ui-math[^>]*><i>D:q<\/i>/)
    expect(html('| a | b |\n|---|---|\n| $x$ | \\(y\\) |')).toMatch(
      /<td>.*<i>I:x<\/i>.*<\/td>\s*<td>.*<i>I:y<\/i>/,
    )
  })

  it('its _ and * are LaTeX, not emphasis', () => {
    const out = html('$a_1*b*c_2$ и \\(x_i * y_i * z\\)')
    expect(out).not.toMatch(/<em>|<strong>/)
    expect(out).toContain('<i>I:a_1*b*c_2</i>')
  })
})

describe('what is not a formula', () => {
  const text: [string, string][] = [
    ['Стоит $5 and $10 за штуку', 'Стоит $5 and $10 за штуку'],
    ['Путь в $HOME и $PATH', 'Путь в $HOME и $PATH'],
    ['echo $HOME/$USER', 'echo $HOME/$USER'],
    ['от $5 до $10, итого $15.', 'от $5 до $10, итого $15.'],
    ['5$ и 10$', '5$ и 10$'],
    ['Источник \\[1\\] и \\[2, 3\\]', 'Источник [1] и [2, 3]'],
    ['\\$x$', '$x$'],
  ]
  it.each(text)('%j stays text', (source, shown) => {
    expect(html(source)).toBe(`<p>${shown}</p>\n`)
  })

  it('code keeps its dollars and brackets', () => {
    expect(html('`$x$` и `\\(y\\)`')).toBe('<p><code>$x$</code> и <code>\\(y\\)</code></p>\n')
    const fenced = html('```sh\necho $a$ \\[ b \\]\n$$\nc\n$$\n```')
    expect(fenced).not.toContain('ui-math')
    expect(fenced).toContain('\\[ b \\]')
    expect(html('    $$\n    x\n    $$')).not.toContain('ui-math')
  })
})

describe('a formula that is not drawn shows its source whole', () => {
  it('no renderer yet', () => {
    expect(plain('\\(a_1\\)')).toBe(
      '<p><span class="ui-math ui-math--source" data-md-math="\\(a_1\\)">\\(a_1\\)</span></p>\n',
    )
    expect(plain('\\[\nx \\le 5.\n\\]')).toBe(
      '<div class="ui-math ui-math--display ui-math--source" data-md-math="\\[\nx \\le 5.\n\\]" tabindex="0">\\[\nx \\le 5.\n\\]</div>\n',
    )
  })

  it('one the renderer cannot read', () => {
    const out = markdownHtml('До \\(\\frac{a}{\\) после', { words, math: () => null })
    expect(out).toBe(
      '<p>До <span class="ui-math ui-math--source" data-md-math="\\(\\frac{a}{\\)">\\(\\frac{a}{\\)</span> после</p>\n',
    )
  })
})

describe('an answer still being written', () => {
  it('a formula on its own lines is its source until it closes, the text above untouched', () => {
    const before = html('Имеем:\n\\[\nx_1 + x_2 *')
    expect(before).toBe(
      '<p>Имеем:</p>\n<div class="ui-math ui-math--display ui-math--source" data-md-math="\\[\nx_1 + x_2 *" tabindex="0">\\[\nx_1 + x_2 *</div>\n',
    )
    const after = html('Имеем:\n\\[\nx_1 + x_2 * y\n\\]\n')
    expect(after).toBe(
      '<p>Имеем:</p>\n<div class="ui-math ui-math--display" data-md-math="\\[\nx_1 + x_2 * y\n\\]" tabindex="0"><i>D:x_1 + x_2 * y</i></div>\n',
    )
  })

  it('one inside a line keeps its backslash and marks until it closes', () => {
    expect(html('Пусть \\(x_1 *a* + ')).toBe(
      '<p>Пусть <span class="ui-math ui-math--source" data-md-math="\\(x_1 *a* +">\\(x_1 *a* +</span></p>\n',
    )
    expect(html('Пусть $x_1 + ')).toBe('<p>Пусть $x_1 +</p>\n')
  })
})

describe('KaTeX', () => {
  const draw = katexRenderer(katex)
  it('draws the formulas of the issue', () => {
    for (const tex of [
      '\\binom{15}{3}=455',
      'x_1+x_2+x_3+x_4 \\le 5. \\qquad (1)',
      '\\frac{a}{b}',
      '\\sum_{i=1}^{n} x_i',
      '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}',
    ]) {
      expect(draw(tex, true)).toContain('class="katex-display"')
      expect(draw(tex, false)).toContain('class="katex"')
    }
  })
  it('gives up on what it cannot read, and on nothing else', () => {
    expect(draw('\\frac{a}{', false)).toBeNull()
    expect(draw('\\notacommand{x}', true)).toBeNull()
    expect(draw('\\text{шаров} = 12', false)).toContain('шаров')
  })
  it('never lets a formula put a link or a script on the page', () => {
    const out = draw('\\href{javascript:alert(1)}{x}', false)
    expect(out ?? '').not.toMatch(/<a\b|href=/)
  })
})

test('a whole answer through KaTeX: formulas drawn, prices and paths left alone', () => {
  const out = markdownHtml(
    'Ответ \\(\\binom{15}{3}\\) при $5 and $10 в $HOME:\n\n$$\\frac{a}{b}$$',
    { words, math: katexRenderer(katex) },
  )
  expect(out.match(/class="katex"/g)).toHaveLength(2)
  expect(out).toContain('при $5 and $10 в $HOME:')
  expect(out).toContain('data-md-math="$$\\frac{a}{b}$$"')
})

// #1038: the person's own message is shown as typed — formulas are for answers only. The rules
// still find them, or Markdown would eat their backslashes; they come out as their source.
describe('a text shown as typed', () => {
  const typed = (src: string) => markdownHtml(src, { words, math, typed: true })
  it('every delimiter stays as written, nothing is drawn or marked', () => {
    const out = typed(
      'Найди \\(x_1\\) и $y*z*w$:\n\n\\[ \\binom{15}{3} = 455 \\]\n\n$$\nx_1+x_2 \\le 5\n$$\n\nи \\[ a<b \\] тут',
    )
    expect(out).toBe(
      '<p>Найди \\(x_1\\) и $y*z*w$:</p>\n' +
        '<p>\\[ \\binom{15}{3} = 455 \\]</p>\n' +
        '<p>$$<br>\nx_1+x_2 \\le 5<br>\n$$</p>\n' +
        '<p>и \\[ a&lt;b \\] тут</p>\n',
    )
    expect(out).not.toMatch(/ui-math|data-md-math|<i>|<em>/)
  })
  it('one left open is text too', () => {
    expect(typed('так \\(x_1 *a* +')).toBe('<p>так \\(x_1 *a* +</p>\n')
    expect(typed('\\[\nx_1 +')).toBe('<p>\\[<br>\nx_1 +</p>\n')
  })
  it('the rest of Markdown still reads', () => {
    expect(typed('**важно** и `$x$`')).toBe('<p><strong>важно</strong> и <code>$x$</code></p>\n')
  })
})
