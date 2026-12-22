// #1165: running text is drawn natively by the host's Markdown view, on Android and iOS alike. The
// blocks the package read go back to Markdown for it: what the package means by a piece (a file's
// name, an attachment's mark, a formula left as typed) is written so the view draws the same, and
// nothing the package reads as words turns into markup there.
import { describe, expect, test } from 'vitest'
import { parseMarkdown } from '../src/native/markdown.ts'
import { flowMarkdown, linkTarget, plainMarkdown } from '../src/native/flow-markdown.ts'
import type { FlowBlock } from '../src/native/SelectableFlow.tsx'

const flow = (md: string): FlowBlock[] => parseMarkdown(md, { math: false }) as FlowBlock[]
const files = (known: Record<string, string>) => (name: string) => known[name] ?? null

describe('flowMarkdown', () => {
  test('headings, paragraphs and an ordered list keep their shape and their first number', () => {
    const md = flowMarkdown(flow('## Итог\n\nДва шага:\n\n3. первый\n4. второй'), { math: false })
    expect(md).toBe('## Итог\n\nДва шага:\n\n3. первый\n4. второй')
  })

  test('a bullet list is a bullet list', () => {
    expect(flowMarkdown(flow('- раз\n- два'), { math: false })).toBe('- раз\n- два')
  })

  test('code inside bold stays code (the old text showed its backticks)', () => {
    expect(flowMarkdown(flow('**Через `nx_invoke_read`**: дальше'), { math: false })).toBe(
      '**Через `nx_invoke_read`**: дальше',
    )
  })

  test('words the package reads as words are escaped: no markup appears from them', () => {
    const md = flowMarkdown(flow('nx_export_*/ и 2*3*4, a_b_c; [x](tel:123) <b>'), {
      math: false,
    })
    expect(md).toBe('nx\\_export\\_\\*/ и 2\\*3\\*4, a\\_b\\_c; \\[x\\]\\(tel:123\\) \\<b\\>')
  })

  test('a line that would start a block of its own stays a line of words', () => {
    expect(flowMarkdown([{ kind: 'paragraph', text: '1. не список' }], { math: false })).toBe(
      '1\\. не список',
    )
    expect(flowMarkdown([{ kind: 'paragraph', text: '- не пункт' }], { math: false })).toBe(
      '\\- не пункт',
    )
    expect(flowMarkdown([{ kind: 'paragraph', text: '2) не пункт' }], { math: false })).toBe(
      '2\\) не пункт',
    )
    expect(flowMarkdown([{ kind: 'paragraph', text: '# не заголовок' }], { math: false })).toBe(
      '\\# не заголовок',
    )
  })

  test('inline code that names a file of the chat is a link to it; other code stays code', () => {
    const md = flowMarkdown(flow('Смотри `src/app.ts` и `react-dom/client`.'), {
      math: false,
      fileOf: files({ 'src/app.ts': '/work/src/app.ts' }),
    })
    expect(md).toBe('Смотри [`src/app.ts`](buff-file:%2Fwork%2Fsrc%2Fapp.ts) и `react-dom/client`.')
  })

  test('a link to a file that is there opens it; to one that is not, its words only', () => {
    const fileOf = files({ 'a.md': '/w/a.md' })
    expect(flowMarkdown(flow('[план](a.md), [нет](b.md)'), { math: false, fileOf })).toBe(
      '[план](buff-file:%2Fw%2Fa.md), нет',
    )
  })

  test('web, mail and heading links are kept; their words may hold code', () => {
    const md = flowMarkdown(
      flow('[сайт](https://buff.systems), [`x`](mailto:a@b.c), [итог](#итог)'),
      { math: false },
    )
    expect(md).toBe('[сайт](https://buff.systems), [`x`](mailto:a@b.c), [итог](#итог)')
  })

  test("a bare address is a link to itself; an address as a link's words stays words", () => {
    expect(flowMarkdown(flow('см. https://buff.systems, дальше'), { math: false })).toBe(
      'см. [https://buff.systems](https://buff.systems), дальше',
    )
    expect(flowMarkdown(flow('[https://a.b](https://c.d)'), { math: false })).toBe(
      '[https://a.b](https://c.d)',
    )
  })

  test('an inline picture reads as its name', () => {
    const block = { kind: 'paragraph', text: 'до ![схема](x.png) после' } as const
    expect(flowMarkdown([block], { math: false })).toBe('до схема после')
  })

  test('a formula not drawn is its source, as typed', () => {
    expect(flowMarkdown(flow('где $a_1$ мало'), { math: true })).toBe('где $a\\_1$ мало')
  })

  test('an item with paragraphs under it keeps them inside the item', () => {
    const md = flowMarkdown(flow('1. раз\n\n   ещё о первом\n2. два'), { math: false })
    expect(md).toBe('1. раз\n\n   ещё о первом\n\n2. два')
  })

  test('the marks of held attachments are presses; a mark not held stays words', () => {
    const md = flowMarkdown(flow('Смотри [Картинка 1] и [Картинка 9]'), {
      math: false,
      marks: new Set([1]),
    })
    expect(md).toBe('Смотри [Картинка 1](buff-mark:1) и \\[Картинка 9\\]')
  })
})

describe('plainMarkdown — the person’s own message as typed', () => {
  test('stars and backticks are theirs, an address is a link, every line break is kept', () => {
    expect(plainMarkdown('**не жирный** `x`\nсм. https://buff.systems\n\nконец')).toBe(
      '\\*\\*не жирный\\*\\* \\`x\\`\\\nсм. [https://buff.systems](https://buff.systems)\\\n\\\nконец',
    )
  })
})

describe('linkTarget', () => {
  test('a press goes only where the package lets a text lead', () => {
    expect(linkTarget('https://buff.systems')).toEqual({ kind: 'web', url: 'https://buff.systems' })
    expect(linkTarget('mailto:a@b.c')).toEqual({ kind: 'web', url: 'mailto:a@b.c' })
    expect(linkTarget('#%D0%B8%D1%82%D0%BE%D0%B3')).toEqual({ kind: 'anchor', name: 'итог' })
    expect(linkTarget('buff-file:%2Fw%2Fa.md')).toEqual({ kind: 'file', path: '/w/a.md' })
    expect(linkTarget('buff-mark:2')).toEqual({ kind: 'mark', n: 2 })
    expect(linkTarget('tel:123')).toBeNull()
    expect(linkTarget('javascript:alert(1)')).toBeNull()
  })
})
