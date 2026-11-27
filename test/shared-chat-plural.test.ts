import assert from 'node:assert/strict'
import { test } from 'vitest'
import { pluralForm } from '../src/shared/chat/plural.ts'

test('the written-out rule agrees with Intl.PluralRules on every count a person meets', () => {
  for (const locale of ['ru', 'en']) {
    const intl = new Intl.PluralRules(locale)
    for (let n = 0; n <= 1200; n++)
      assert.equal(pluralForm(n, locale), intl.select(n), `${locale} ${n}`)
  }
})

test('a regional locale takes its language’s rule', () => {
  assert.equal(pluralForm(3, 'ru-RU'), 'few')
  assert.equal(pluralForm(3, 'en-GB'), 'other')
})
