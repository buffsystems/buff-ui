// The chat's Markdown as HTML (#969): raw HTML stays text, a code block gets a header with its
// language and two buttons, a wide table sits in a box that scrolls by itself, and a path in
// backticks becomes a link when the app says where it leads.
import { expect, test } from 'vitest'
import { markdownHtml, pluginBlocks } from '../src/react/markdown-html.ts'

const words = { copy: 'Copy', wrap: 'Wrap lines', table: 'Table', code: 'Code' }
const html = (src: string, more: Parameters<typeof markdownHtml>[1] = { words }) =>
  markdownHtml(src, more)

test('raw HTML in an answer is shown as text, never run', () => {
  const out = html('<img src=x onerror=alert(1)> <script>alert(2)</script>')
  expect(out).not.toContain('<img')
  expect(out).not.toContain('<script')
  expect(out).toContain('&lt;script&gt;')
})

test('a picture by address is never fetched: a web one is a link, a file of the machine its path', () => {
  const remote = html('![cat](https://example.com/cat.png)')
  expect(remote).not.toContain('<img')
  expect(remote).toContain(
    '<a href="https://example.com/cat.png" target="_blank" rel="noopener noreferrer">cat</a>',
  )
  const local = html('![Круг](sandbox:/home/user/pictures/circle.png)', {
    words,
    pathHref: (p) => (p.startsWith('/home/user/') ? `#file=${p}` : null),
  })
  expect(local).not.toContain('<img')
  expect(local).not.toContain('sandbox:')
  expect(local).toContain('data-md-path="/home/user/pictures/circle.png"')
})

test('a code block has a header: language, wrap, copy', () => {
  const out = html('```ts\nconst a: number = 1\n```')
  expect(out).toContain('class="ui-codeblock"')
  expect(out).toContain('<span class="ui-codeblock__lang">ts</span>')
  expect(out).toMatch(/data-md-action="wrap"[^>]*aria-pressed="false"[^>]*>Wrap lines</)
  expect(out).toMatch(/data-md-action="copy"[^>]*>Copy</)
  expect(out).toContain('hljs-keyword')
})

test('a block without a language is named by the generic word and escaped', () => {
  const out = html('```\n<b>x</b>\n```')
  expect(out).toContain('<span class="ui-codeblock__lang">Code</span>')
  expect(out).toContain('&lt;b&gt;x&lt;/b&gt;')
})

test('a table sits in a focusable box that scrolls inside itself', () => {
  const out = html('| a | b |\n|---|---|\n| 1 | 2 |')
  expect(out).toMatch(
    /<div class="ui-table-scroll" tabindex="0" role="region" aria-label="Table"><table>/,
  )
  expect(out).toContain('</table></div>')
})

test('a link opens in a new tab and leaks no referrer; a bare file name is not a link', () => {
  const out = html('See https://example.com and run-tests.sh')
  expect(out).toContain('href="https://example.com" target="_blank" rel="noopener noreferrer"')
  expect(out).not.toContain('href="http://run-tests.sh"')
})

test('a path in backticks is a link where the app knows the place', () => {
  const pathHref = (p: string) => (p.startsWith('/home/user/') ? `/files?path=${p}` : null)
  const out = html('Saved as `/home/user/pictures/latte.png`, not `/etc/passwd`.', {
    words,
    pathHref,
  })
  expect(out).toContain(
    '<a class="ui-path" href="/files?path=/home/user/pictures/latte.png" data-md-path="/home/user/pictures/latte.png"><code>/home/user/pictures/latte.png</code></a>',
  )
  expect(out).toContain('<code>/etc/passwd</code>')
  expect(out).not.toContain('data-md-path="/etc/passwd"')
})

test('a link without a scheme shows its path instead of leading into the app', () => {
  const out = html('[the report](docs/report.md)')
  expect(out).not.toContain('href="docs/report.md"')
  expect(out).toContain('<code>docs/report.md</code>')
})

test('one line break in the source is a line break on the page', () => {
  expect(html('Имя: Анна\nГород: Казань')).toContain('<br>')
})

// Chat plugins (#595): a code block a plugin draws leaves a numbered slot instead of code.
const drawn = { words, plugins: (name: string) => name === 'chart' }

test('a block a plugin draws becomes an empty numbered slot, other blocks stay code', () => {
  const out = html('```chart\n{"a":1}\n```\n\n```js\nlet a\n```\n\n```chart\n{"b":2}\n```', drawn)
  expect(out).toContain('<div class="ui-plugin" data-md-plugin="chart" data-md-plugin-n="0"></div>')
  expect(out).toContain('<div class="ui-plugin" data-md-plugin="chart" data-md-plugin-n="1"></div>')
  expect(out.match(/ui-codeblock"/g)).toHaveLength(1)
  expect(out).not.toContain('{&quot;a&quot;:1}')
})

test('without plugins every block is code, as before', () => {
  expect(html('```chart\n{"a":1}\n```')).toContain('ui-codeblock')
})

test('the blocks of plugins are read in slot order, each knowing whether its fence is closed', () => {
  const source = 'Text\n\n```chart\n{"a":1}\n```\n\n```js\nlet a\n```\n\n````chart title\n{"b":\n'
  expect(pluginBlocks(source, drawn.plugins)).toEqual([
    { name: 'chart', text: '{"a":1}', closed: true },
    { name: 'chart', text: '{"b":', closed: false },
  ])
  expect(pluginBlocks('', drawn.plugins)).toEqual([])
})

test('a block inside a list or a quote is found too', () => {
  expect(
    pluginBlocks('- item\n\n  ```chart\n  x\n  ```\n\n> ```chart\n> y\n> ```', drawn.plugins),
  ).toEqual([
    { name: 'chart', text: 'x', closed: true },
    { name: 'chart', text: 'y', closed: true },
  ])
})

// #1001: a table of contents links to the text's own headings.
test('a heading carries its anchor; a link to it opens no tab', () => {
  const out = html(
    '- [2. Рынок](#2-рынок-и-конкуренты-где-есть-пятно)\n\n## 2. Рынок и конкуренты: где есть пятно\n\n## Итог\n\n## Итог',
  )
  expect(out).toContain('<a href="#2-%D1%80%D1%8B%D0%BD%D0%BE%D0%BA')
  expect(out).toContain('data-md-anchor="2-рынок-и-конкуренты-где-есть-пятно"')
  expect(out).not.toMatch(/data-md-anchor[^>]*target=/)
  expect(out).toContain('<h2 data-md-heading="2-рынок-и-конкуренты-где-есть-пятно">')
  expect(out).toContain('<h2 data-md-heading="итог-1">')
})
