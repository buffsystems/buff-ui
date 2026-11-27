// `@buff/ui/chat-model` (#969) is read by a client's logic with no face around it: the entry
// and everything it pulls in must stay free of React, React Native and the native face.
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import pkg from '../package.json' with { type: 'json' }
import { parseAddresses, parseMarkdown, sizeLabel, usedPercent } from '../src/shared/index.ts'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

function reach(file: string, seen = new Set<string>()): Set<string> {
  if (seen.has(file)) return seen
  seen.add(file)
  const source = readFileSync(file, 'utf8')
  for (const [, spec] of source.matchAll(/from\s+'([^']+)'/g)) {
    if (spec.startsWith('.')) reach(resolve(dirname(file), spec), seen)
    else seen.add(`pkg:${spec}`)
  }
  return seen
}

test('the package exports the neutral model', () => {
  expect(pkg.exports['./chat-model']).toBe('./src/shared/index.ts')
})

test('the neutral model reaches no face and no package', () => {
  const files = [...reach(resolve(root, 'src/shared/index.ts'))]
  expect(files.filter((f) => f.startsWith('pkg:'))).toEqual([])
  expect(files.filter((f) => !f.startsWith(resolve(root, 'src/shared')))).toEqual([])
})

test('the pure helpers come through the entry', () => {
  expect(parseMarkdown('# A')[0]).toEqual({ kind: 'heading', level: 1, text: 'A' })
  expect(sizeLabel(2048)).toBe('2 KB')
  // One formatter for every client (C1-09): the page's language, its units and its comma.
  expect(sizeLabel(312)).toBe('312 B')
  expect(sizeLabel(1.25 * 1024 ** 2, 'ru')).toBe('1,3 МБ')
  expect(sizeLabel(2 * 1024 ** 3, 'ru')).toBe('2 ГБ')
  expect(usedPercent(1, 4)).toBe(25)
})

// C1-12: the person's own message is plain text; only its web addresses are links.
test('plain text keeps its marks and finds its web addresses', () => {
  expect(parseAddresses('см. **это**: https://buff.systems/a?b=1, и `то`')).toEqual([
    { kind: 'text', text: 'см. **это**: ' },
    { kind: 'link', text: 'https://buff.systems/a?b=1', url: 'https://buff.systems/a?b=1' },
    { kind: 'text', text: ', и `то`' },
  ])
  expect(parseAddresses('javascript:alert(1) file:///etc')).toEqual([
    { kind: 'text', text: 'javascript:alert(1) file:///etc' },
  ])
})
