// @vitest-environment jsdom
// Formulas in an answer on the page (#1029): KaTeX comes with the first formula, the source
// stands whole until then; a copy of the text takes each formula as its LaTeX.
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'
import { Markdown, UserMessage } from '../src/react/index.ts'
import { selectedSource } from '../src/react/math-copy.ts'

afterEach(cleanup)

test('a text without a formula draws at once and asks for nothing', () => {
  const { container } = render(<Markdown source="Стоит $5 and $10, путь в $HOME." />)
  expect(container.querySelector('.ui-math')).toBeNull()
  expect(container.textContent).toContain('$5 and $10')
})

test('the first formula shows its source, then is drawn; the next one is drawn at once', async () => {
  const first = render(<Markdown source={'Пусть \\(x_1\\).\n\n$$\\binom{15}{3}$$'} />)
  // (When KaTeX is already here from another test the source state is skipped.)
  await waitFor(() => expect(first.container.querySelectorAll('.katex')).toHaveLength(2))
  expect(first.container.querySelector('.ui-math--source')).toBeNull()
  expect(first.container.querySelector('.ui-math--display .katex-display')).not.toBeNull()

  const next = render(<Markdown source="И $y$." />)
  expect(next.container.querySelectorAll('.katex')).toHaveLength(1)
})

test('a formula KaTeX cannot read is its whole source in the code face', async () => {
  const { container } = render(<Markdown source={'Тут \\(\\frac{a}{\\) и \\(b\\).'} />)
  await waitFor(() => expect(container.querySelectorAll('.katex')).toHaveLength(1))
  const failed = container.querySelector('.ui-math--source')
  expect(failed?.textContent).toBe('\\(\\frac{a}{\\)')
})

test('a streamed formula: source while open, the formula once closed, the text above kept', async () => {
  const view = render(<Markdown source={'Имеем:\n\n\\[\nx_1 +'} streaming />)
  const lead = view.container.querySelector('p')
  expect(view.container.querySelector('.ui-math--source')?.textContent).toBe('\\[\nx_1 +')
  view.rerender(<Markdown source={'Имеем:\n\n\\[\nx_1 + x_2\n\\]'} streaming />)
  await waitFor(() => expect(view.container.querySelector('.katex-display')).not.toBeNull())
  expect(view.container.querySelector('.ui-math--source')).toBeNull()
  expect(view.container.querySelector('p')).toBe(lead)
})

test('a copy takes the LaTeX of each formula in the selection', async () => {
  const { container } = render(<Markdown source={'До \\(a_1\\) и $b$ после\n\n$$c$$\n\nконец'} />)
  await waitFor(() => expect(container.querySelectorAll('.katex')).toHaveLength(3))
  const prose = container.querySelector<HTMLElement>('.ui-prose')!
  const selection = document.getSelection()!
  selection.selectAllChildren(prose)
  const text = selectedSource(prose)!
  expect(text.replace(/\s+/g, ' ').trim()).toBe('До \\(a_1\\) и $b$ после $$c$$ конец')

  let copied = ''
  fireEvent.copy(prose, {
    clipboardData: { setData: (_: string, value: string) => (copied = value) },
  })
  expect(copied).toContain('\\(a_1\\)')

  // A selection without a formula is the browser's own business.
  selection.selectAllChildren(prose.querySelector('p:last-child')!)
  expect(selectedSource(prose)).toBeNull()
})

// #1038: formulas are for answers. The person's own message is shown as typed.
test("the person's message keeps its formulas as typed; the answer beside it draws them", async () => {
  const typed = 'Реши \\(x_1\\), $y$:\n\n\\[ \\binom{15}{3} = 455 \\]\n\n$$x_1+x_2 \\le 5$$'
  const view = render(
    <>
      <UserMessage text={typed} />
      <div data-testid="answer">
        <Markdown source={typed} />
      </div>
    </>,
  )
  await waitFor(() => expect(view.getByTestId('answer').querySelectorAll('.katex').length).toBe(4))
  const bubble = view.container.querySelector<HTMLElement>('.ui-msg__bubble')!
  expect(bubble.querySelector('.katex, .ui-math, [data-md-math]')).toBeNull()
  for (const source of ['\\(x_1\\)', '$y$', '\\[ \\binom{15}{3} = 455 \\]', '$$x_1+x_2 \\le 5$$'])
    expect(bubble.textContent).toContain(source)
})
