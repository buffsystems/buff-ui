// Running text as pieces (#972, R2-35): links are web and mail addresses only.
import { expect, test } from 'vitest'
import { parseInline } from '../src/shared/markdown.ts'

test('bold, code, a named link and a bare address are pieces; the rest is plain text', () => {
  expect(
    parseInline(
      'См. **важно** `a.ts` и [сайт](https://buff.systems/x) или https://example.com/a?b=1.',
    ),
  ).toEqual([
    { kind: 'text', text: 'См. ' },
    { kind: 'bold', text: 'важно' },
    { kind: 'text', text: ' ' },
    { kind: 'code', text: 'a.ts' },
    { kind: 'text', text: ' и ' },
    { kind: 'link', text: 'сайт', url: 'https://buff.systems/x' },
    { kind: 'text', text: ' или ' },
    { kind: 'link', text: 'https://example.com/a?b=1', url: 'https://example.com/a?b=1' },
    { kind: 'text', text: '.' },
  ])
})

test('the punctuation after a bare address is not part of it', () => {
  expect(parseInline('(https://a.io/x), потом')[1]).toEqual({
    kind: 'link',
    text: 'https://a.io/x',
    url: 'https://a.io/x',
  })
})

test('only web and mail addresses are links: another scheme stays text', () => {
  expect(parseInline('[открыть](buff://oauth?code=1) и [код](javascript:alert(1))')).toEqual([
    { kind: 'text', text: '[открыть](buff://oauth?code=1) и [код](javascript:alert(1))' },
  ])
  expect(parseInline('[почта](mailto:a@b.io)')).toEqual([
    { kind: 'link', text: 'почта', url: 'mailto:a@b.io' },
  ])
})

test('an address inside code stays code', () => {
  expect(parseInline('`curl https://a.io`')).toEqual([{ kind: 'code', text: 'curl https://a.io' }])
})

// #977: emphasis and strikethrough, as GFM writes them.
test('*italic*, _italic_, __bold__ and ~~struck~~ are pieces', () => {
  expect(parseInline('*раз* _два_ __три__ ~~четыре~~')).toEqual([
    { kind: 'italic', text: 'раз' },
    { kind: 'text', text: ' ' },
    { kind: 'italic', text: 'два' },
    { kind: 'text', text: ' ' },
    { kind: 'bold', text: 'три' },
    { kind: 'text', text: ' ' },
    { kind: 'strike', text: 'четыре' },
  ])
})

test('stars and underscores inside words and around spaces stay text', () => {
  for (const text of [
    'snake_case_name',
    '2*3*4',
    '5 * 3 = 15',
    'a _ b _ c',
    '~~ x ~~',
    'my__dunder__name',
  ])
    expect(parseInline(text)).toEqual([{ kind: 'text', text }])
})

test('a link next to emphasis is still a link; an address keeps its underscores', () => {
  expect(parseInline('_см._ https://a.io/x_y_z')).toEqual([
    { kind: 'italic', text: 'см.' },
    { kind: 'text', text: ' ' },
    { kind: 'link', text: 'https://a.io/x_y_z', url: 'https://a.io/x_y_z' },
  ])
})
