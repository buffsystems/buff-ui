import assert from 'node:assert/strict'
import { test } from 'vitest'
import { chatWords, fill } from '../src/shared/chat/dictionary.ts'
import { wordsEn } from '../src/shared/chat/words-en.ts'
import { wordsRu } from '../src/shared/chat/words-ru.ts'

test('ru and en have the same keys, none empty, the same placeholders', () => {
  assert.deepEqual(Object.keys(wordsEn).sort(), Object.keys(wordsRu).sort())
  const vars = (text: string): string[] => (text.match(/\{\w+\}/g) ?? []).sort()
  for (const key of Object.keys(wordsRu) as (keyof typeof wordsRu)[]) {
    assert.notEqual(wordsRu[key].trim(), '', key)
    assert.notEqual(wordsEn[key].trim(), '', key)
    assert.deepEqual(vars(wordsEn[key]), vars(wordsRu[key]), key)
  }
})

test('the shared table as a translator: a key in, words with the variables filled out', () => {
  assert.equal(chatWords('ru')('act.worked', { time: '21 с' }), 'Работал 21 с')
  assert.equal(chatWords('en')('slash.plan'), 'Turn Plan mode on or off')
})

test('fill leaves a variable nobody gave as written', () => {
  assert.equal(fill('{n} of {all}', { n: 2 }), '2 of {all}')
  assert.equal(fill('plain'), 'plain')
})
