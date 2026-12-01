// #1047, #1048: the phone's Markdown reads pictures and links to files — a picture on its own line
// is a picture block; a link without a scheme names a file, never another app's address.
import { expect, test } from 'vitest'
import { parseInline, parseMarkdown } from '../src/native/markdown.ts'

test('a picture on its own line is a picture block, local or on the web', () => {
  expect(parseMarkdown('![AS-IS: схема](diagrams/01-as-is.svg)')).toEqual([
    { kind: 'image', alt: 'AS-IS: схема', src: 'diagrams/01-as-is.svg' },
  ])
  expect(parseMarkdown('Текст\n\n![](https://example.com/a.png)\n\nДальше')).toEqual([
    { kind: 'paragraph', text: 'Текст' },
    { kind: 'image', alt: '', src: 'https://example.com/a.png' },
    { kind: 'paragraph', text: 'Дальше' },
  ])
})

test('several pictures in one paragraph are a block each', () => {
  expect(parseMarkdown('![a](a.png) ![b](b.jpg)')).toEqual([
    { kind: 'image', alt: 'a', src: 'a.png' },
    { kind: 'image', alt: 'b', src: 'b.jpg' },
  ])
})

test('a paragraph with pictures among its words is its words and the pictures in order', () => {
  expect(parseMarkdown('Картинки: ![png](d/a.png) и ![svg](d/b.svg) — вот.')).toEqual([
    { kind: 'paragraph', text: 'Картинки:' },
    { kind: 'image', alt: 'png', src: 'd/a.png' },
    { kind: 'paragraph', text: 'и' },
    { kind: 'image', alt: 'svg', src: 'd/b.svg' },
    { kind: 'paragraph', text: '— вот.' },
  ])
})

test('a link without a scheme is a file link; another scheme is not a link at all', () => {
  expect(parseInline('см. [приложение](appendices/inv.md).')).toEqual([
    { kind: 'text', text: 'см. ' },
    { kind: 'link', text: 'приложение', url: 'appendices/inv.md', file: true },
    { kind: 'text', text: '.' },
  ])
  expect(parseInline('[x](javascript:alert(1))')[0]).toEqual({
    kind: 'text',
    text: '[x](javascript:alert(1))',
  })
  expect(parseInline('[site](https://a.b/c)')).toEqual([
    { kind: 'link', text: 'site', url: 'https://a.b/c' },
  ])
})

test('a picture inside running text is its name, not a broken image', () => {
  expect(parseInline('схема ![AS-IS](d.svg) ниже')).toEqual([
    { kind: 'text', text: 'схема ' },
    { kind: 'image', alt: 'AS-IS', src: 'd.svg' },
    { kind: 'text', text: ' ниже' },
  ])
})
