import { afterEach, expect, test, vi } from 'vitest'
import { dateFormat } from '../src/shared/date-format.ts'

afterEach(() => void vi.restoreAllMocks())

test('one formatter for the same words, another for others (#1303)', () => {
  const time = { hour: '2-digit', minute: '2-digit' } as const
  expect(dateFormat('ru', time)).toBe(dateFormat('ru', { ...time }))
  expect(dateFormat('en', time)).not.toBe(dateFormat('ru', time))
  expect(dateFormat('ru', { day: 'numeric' })).not.toBe(dateFormat('ru', time))
})

test('in another time zone the clock is not the old one', () => {
  const time = { hour: '2-digit' } as const
  const before = dateFormat('ru', time)
  vi.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(-721)
  expect(dateFormat('ru', time)).not.toBe(before)
})
