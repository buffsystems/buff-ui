// The screenshot plan of `make shots` (#969): every story at four viewports, in both themes
// and both languages, each into a file whose name says which.
import { expect, test } from 'vitest'
import {
  pickStories,
  SHORT_VIEWPORTS,
  shotPath,
  shotUrl,
  VARIANTS,
  VIEWPORTS,
} from '../scripts/shot-plan.ts'

test('the four form factors: one under a mouse, three under a finger', () => {
  expect(VIEWPORTS.map((v) => [v.name, v.width, v.height, v.touch])).toEqual([
    ['desktop', 1440, 900, false],
    ['tablet-landscape', 1180, 820, true],
    ['tablet-portrait', 820, 1180, true],
    ['phone', 390, 844, true],
  ])
})

test('two short windows ride along: a small laptop and a phone held sideways', () => {
  expect(SHORT_VIEWPORTS.map((v) => [v.name, v.width, v.height, v.touch])).toEqual([
    ['laptop-short', 1366, 600, false],
    ['phone-landscape', 844, 390, true],
  ])
})

test('both languages in both themes', () => {
  expect(VARIANTS).toEqual([
    { lang: 'ru', theme: 'light' },
    { lang: 'ru', theme: 'dark' },
    { lang: 'en', theme: 'light' },
    { lang: 'en', theme: 'dark' },
  ])
})

test('a shot is named by its story, viewport, language and theme', () => {
  expect(shotPath('chat-shell--docked', 'phone', { lang: 'en', theme: 'dark' })).toBe(
    'chat-shell--docked/phone-en-dark.png',
  )
})

test('the story opens alone, with the language and the theme as globals', () => {
  expect(shotUrl('http://127.0.0.1:1', 'chat-shell--docked', { lang: 'ru', theme: 'dark' })).toBe(
    'http://127.0.0.1:1/iframe.html?id=chat-shell--docked&viewMode=story&globals=locale:ru;theme:dark',
  )
})

test('stories are picked by prefix; docs pages are never shot', () => {
  const index = {
    entries: {
      a: { id: 'chat-shell--docked', type: 'story' },
      b: { id: 'chat-shell--docs', type: 'docs' },
      c: { id: 'overlays-drawer--tab-sheet', type: 'story' },
    },
  }
  expect(pickStories(index, ['chat-'])).toEqual(['chat-shell--docked'])
  expect(pickStories(index, [])).toEqual(['chat-shell--docked', 'overlays-drawer--tab-sheet'])
})
