// @vitest-environment jsdom
// Formulas on the phone (#1029): MathJax turns LaTeX into an SVG picture in plain JavaScript and
// the host app's SVG component draws it; a formula that cannot be read, one still being written,
// and any formula in an app without that component are shown as their whole source.
import { cleanup, render, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, test } from 'vitest'
import { AssistantTurn, NativeProvider, Prose, UserTurn } from '../src/native/index.ts'
import { loadTypeset } from '../src/native/math-svg.ts'
import { storyIcons } from '../stories/mobile/icons.ts'

afterEach(cleanup)

function Svg({ xml, width, height }: { xml: string; width: number; height: number }) {
  return <i data-svg={xml.slice(0, 4)} data-w={Math.round(width)} data-h={Math.round(height)} />
}

const show = (markdown: string, streaming = false, svg: typeof Svg | null = Svg) =>
  render(
    <NativeProvider icons={storyIcons} host={svg ? { svg } : {}}>
      <Prose markdown={markdown} streaming={streaming} />
    </NativeProvider>,
  )

describe('MathJax', () => {
  it('draws the formulas of the issue as self-contained pictures with their size', async () => {
    const typeset = await loadTypeset()
    for (const tex of [
      '\\binom{15}{3}=455',
      'x_1+x_2+x_3+x_4 \\le 5. \\qquad (1)',
      'x_1+\\dots+x_4=12',
      '\\frac{a}{b}',
      '\\sum_{i=1}^{n} x_i',
      '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}',
      '\\text{шаров} = 12',
    ]) {
      const picture = typeset(tex, true)
      expect(picture, tex).not.toBeNull()
      expect(picture!.xml.startsWith('<svg')).toBe(true)
      expect(picture!.xml).toContain('currentColor')
      // Nothing outside the picture: no shared glyph table, no link.
      expect(picture!.xml).not.toMatch(/<use|href=/)
      expect(picture!.width).toBeGreaterThan(0.5)
      expect(picture!.height).toBeGreaterThan(0.4)
    }
  })

  it('a fraction hangs below the baseline, a plain letter does not', async () => {
    const typeset = await loadTypeset()
    expect(typeset('\\frac{a}{b}', false)!.depth).toBeGreaterThan(0.2)
    expect(typeset('x', false)!.depth).toBeLessThan(0.05)
  })

  it('gives up on what it cannot read', async () => {
    const typeset = await loadTypeset()
    expect(typeset('\\frac{a}{', false)).toBeNull()
    expect(typeset('\\notacommand{x}', true)).toBeNull()
    expect(typeset('a }', true)).toBeNull()
  })
})

test('an answer: each formula a picture, set apart or inside the line; prices stay text', async () => {
  const view = show('Пусть \\(x_1\\) и $5 and $10.\n\n\\[\n\\binom{15}{3}\n\\]\n\nИтог.')
  await waitFor(() => expect(view.container.querySelectorAll('[data-svg]')).toHaveLength(2))
  expect(view.getByTestId('prose-math-inline')).toBeTruthy()
  expect(view.getByTestId('prose-math').querySelector('[data-svg]')).not.toBeNull()
  expect(view.container.textContent).toContain('$5 and $10.')
  expect(view.container.textContent).not.toContain('binom')
  // The picture is named by its source for a screen reader.
  expect(view.container.querySelector('[aria-label="\\\\(x_1\\\\)"]')).not.toBeNull()
})

test('a formula that cannot be read is its whole source', async () => {
  const view = show('Тут \\(\\frac{a}{\\) и \\(b\\).')
  await waitFor(() => expect(view.container.querySelectorAll('[data-svg]')).toHaveLength(1))
  expect(view.container.textContent).toContain('Тут \\(\\frac{a}{\\) и')
})

test('a formula still being written is its source so far; once closed, a picture', async () => {
  const view = show('Имеем:\n\n\\[\nx_1 +', true)
  await loadTypeset()
  expect(view.getByTestId('prose-math').textContent).toBe('\\[\nx_1 +')
  view.rerender(
    <NativeProvider icons={storyIcons} host={{ svg: Svg }}>
      <Prose markdown={'Имеем:\n\n\\[\nx_1 + x_2\n\\]'} streaming />
    </NativeProvider>,
  )
  await waitFor(() =>
    expect(view.getByTestId('prose-math').querySelector('[data-svg]')).not.toBeNull(),
  )
})

test('an app that gave no SVG component shows every formula as its source', async () => {
  const view = show('Пусть \\(x_1\\).\n\n$$\\binom{15}{3}$$', false, null)
  await loadTypeset()
  expect(view.container.querySelector('[data-svg]')).toBeNull()
  expect(view.container.textContent).toContain('\\(x_1\\)')
  expect(view.getByTestId('prose-math').textContent).toBe('$$\\binom{15}{3}$$')
})

// #1038 (acceptance of v0.30.0, Android): a formula set apart in the person's bubble was followed
// by ~800 px of empty bubble, and the chat could not be scrolled to its end.
describe("the person's own message", () => {
  const typed = 'Реши \\(x_1\\), $y$:\n\n\\[ \\binom{15}{3} = 455 \\]\n\n$$x_1+x_2 \\le 5$$'

  it('is shown as typed — no formula is drawn; the answer in the same chat draws them', async () => {
    const view = render(
      <NativeProvider icons={storyIcons} host={{ svg: Svg }}>
        <UserTurn text={typed} when="сейчас" />
        <AssistantTurn markdown={typed} />
      </NativeProvider>,
    )
    await waitFor(() => expect(view.container.querySelectorAll('[data-svg]')).toHaveLength(4))
    const [mine] = view.getAllByTestId('prose-flow')
    for (const source of ['\\(x_1\\)', '$y$', '\\[ \\binom{15}{3} = 455 \\]', '$$x_1+x_2 \\le 5$$'])
      expect(mine!.textContent).toContain(source)
    // Both drawn boxes are the answer's: the bubble holds none.
    expect(view.getAllByTestId('prose-math')).toHaveLength(2)
    expect(mine!.parentElement!.querySelector('[data-svg]')).toBeNull()
  })

  it('a text with formulas off draws nothing at all', async () => {
    const view = render(
      <NativeProvider icons={storyIcons} host={{ svg: Svg }}>
        <Prose markdown={'- пункт $k$\n\n> цитата \\(q\\)\n\n| a |\n|---|\n| $c$ |'} math={false} />
      </NativeProvider>,
    )
    await loadTypeset()
    expect(view.container.querySelector('[data-svg]')).toBeNull()
    expect(view.container.textContent).toContain('пункт $k$')
    expect(view.container.textContent).toContain('цитата \\(q\\)')
    expect(view.container.textContent).toContain('$c$')
  })
})

// The cause of the gap: React Native's sideways scroll box grows (`flexGrow: 1`) into any spare
// height its column has — and a box that hugs its content inside a screen of a known height (the
// bubble) is laid out with the screen's height to spare. A formula's box and a table's never grow.
test('the box of a formula and of a table takes its content height, never the spare height', async () => {
  const view = show('Вот:\n\n$$\\binom{15}{3}$$\n\n| a | b |\n|---|---|\n| 1 | 2 |')
  await waitFor(() => expect(view.container.querySelector('[data-svg]')).not.toBeNull())
  expect(getComputedStyle(view.getByTestId('prose-math')).flexGrow).toBe('0')
  expect(getComputedStyle(view.getByTestId('prose-table')).flexGrow).toBe('0')
})

// #1038 (D2, Android): a picture standing in a line of text does not make the line taller, so a
// formula set apart inside a list item overprinted the text around it. Wherever it sits, such a
// formula is a box of its own between the text before and after; a picture left in a line is
// never taller than the line.
describe('a formula inside other text', () => {
  const sum = '\\sum_{k=1}^{n} k = \\frac{n(n+1)}{2}'
  const drawn = async (markdown: string, boxes: number) => {
    const view = show(markdown)
    await waitFor(() => expect(view.getAllByTestId('prose-math')).toHaveLength(boxes))
    await waitFor(() =>
      expect(view.getAllByTestId('prose-math').every((b) => b.querySelector('[data-svg]'))).toBe(
        true,
      ),
    )
    return view
  }

  it('in a list item is a box between the items, in the item’s indent — never in its line', async () => {
    const view = await drawn(
      `1. Сначала данные.\n2. Затем сумма по формуле: \\[ ${sum} \\]\n3. В конце сверка.`,
      1,
    )
    expect(view.queryByTestId('prose-math-inline')).toBeNull()
    const box = view.getByTestId('prose-math')
    for (const flow of view.getAllByTestId('prose-flow')) expect(flow.contains(box)).toBe(false)
    expect(getComputedStyle(box.parentElement!).marginLeft).not.toBe('0px')
    const [before, after] = view.getAllByTestId('prose-flow')
    expect(before!.textContent).toContain('2.\u00a0Затем сумма по формуле:')
    expect(after!.textContent).toContain('3.\u00a0В конце сверка.')
    // In the order they read: the items before, the formula, the items after.
    expect(before!.compareDocumentPosition(box) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(box.compareDocumentPosition(after!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('in a quote and in a table cell is a box inside them', async () => {
    const view = await drawn(
      '> Тождество \\[ e^{i\\pi}+1=0 \\] связывает константы.\n\n| Случай | Формула |\n|---|---|\n| сумма | $$\\binom{15}{3}$$ |',
      2,
    )
    expect(view.queryByTestId('prose-math-inline')).toBeNull()
    expect(
      view.getByTestId('prose-table').querySelectorAll('[data-testid="prose-math"]'),
    ).toHaveLength(1)
    expect(view.container.textContent).toContain('связывает константы.')
  })

  it('a picture left in a line is never taller than the line', async () => {
    const view = show('Доля $\\frac{\\frac{a}{b}}{\\frac{c}{d}}$ и $x_1$ в строке.')
    await waitFor(() => expect(view.getAllByTestId('prose-math-inline')).toHaveLength(2))
    for (const picture of view.container.querySelectorAll('[data-svg]'))
      expect(Number(picture.getAttribute('data-h'))).toBeLessThanOrEqual(21)
    // One that fits is not shrunk: x₁ keeps the text's size.
    const [, small] = [...view.container.querySelectorAll('[data-svg]')]
    const natural = (await loadTypeset())('x_1', false)!.height * 15
    expect(Number(small!.getAttribute('data-h'))).toBe(Math.round(natural))
  })

  it('every box, wherever it sits, takes its content height', async () => {
    const view = await drawn('1. a $$b$$\n\n> c $$d$$\n\n| e |\n|---|\n| $$f$$ |', 3)
    for (const box of view.getAllByTestId('prose-math'))
      expect(getComputedStyle(box).flexGrow).toBe('0')
  })
})
