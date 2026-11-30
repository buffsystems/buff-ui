import { describe, expect, test } from 'vitest'
import { IMPORT_GUIDES, IMPORT_SOURCES, importProgress } from '../src/shared/import-model.ts'

describe('import of chats (#973)', () => {
  test('progress: passed of total while running; a finished import is whole', () => {
    expect(importProgress({ state: 'running', passed: 30, total: 120 })).toBe(0.25)
    expect(importProgress({ state: 'running', passed: 0, total: 0 })).toBe(0)
    expect(importProgress({ state: 'done', passed: 3, total: 120 })).toBe(1)
  })

  test('every service has the same steps in Russian and English and a link', () => {
    for (const source of IMPORT_SOURCES) {
      const guide = IMPORT_GUIDES[source]
      expect(guide.steps.ru.length).toBeGreaterThan(1)
      expect(guide.steps.en).toHaveLength(guide.steps.ru.length)
      expect(guide.link).toMatch(/^https:\/\//)
    }
  })
})
