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

/** The declarations of `selector` in a file's `@media (pointer: coarse)` blocks, each read up to the next `@media`. */
const underFinger = (name: string, selector: string): string => {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const rule = new RegExp(`(?:^|[}\\s,])${escaped}\\s*\\{([^}]*)\\}`)
  return file(name)
    .split('@media')
    .filter((part) => part.startsWith(' (pointer: coarse)'))
    .map((part) => rule.exec(part)?.[1] ?? '')
    .join('')
}

// #1085: the live check found both at 32 and 28 px under a finger.
test('the view switch on its track is a full touch target under a finger', () => {
  expect(underFinger('chip.css', '.ui-segmented--track > .ui-segmented__item')).toMatch(
    /min-height:\s*2\.75rem/,
  )
})

test('the chips over the box are full touch targets under a finger', () => {
  expect(underFinger('composer.css', '.ui-composer-over .ui-chip')).toMatch(
    /min-height:\s*2\.75rem/,
  )
})
