// A control is as tall as its pointer needs (#969): 36px under a mouse, 44px under a finger —
// by the pointer, never by the window's width (a tablet in landscape is wide and touched).
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import { cssRule } from './css-rule.ts'

const here = dirname(fileURLToPath(import.meta.url))
const file = (name: string): string =>
  readFileSync(join(here, '../styles/components', name), 'utf8')

test('a chip follows the pointer token', () => {
  expect(cssRule('chip.css', '.ui-chip')).toMatch(/min-height:\s*var\(--control-h\)/)
  expect(file('chip.css')).not.toMatch(/min-width: 64rem\) \{\s*\.ui-chip \{/)
})

test('an icon button is a full touch target under a finger', () => {
  const coarse =
    /@media \(pointer: coarse\) \{([\s\S]*?)\n {2}\}/.exec(file('button.css'))?.[1] ?? ''
  expect(coarse).toMatch(/\.ui-btn--icon,\s*\.ui-btn--icon\.ui-btn--sm \{[^}]*width:\s*2\.75rem/)
  expect(coarse).toMatch(/height:\s*2\.75rem/)
})

test('a navigation that follows the pointer has rows of the control height', () => {
  expect(cssRule('nav.css', '.ui-nav--pointer .ui-nav-item')).toMatch(
    /min-height:\s*var\(--control-h\)/,
  )
})
