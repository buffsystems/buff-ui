import { expect, test } from 'vitest'
import { improveChatRows, improveSentRows, improveTryWords } from '../src/shared/improve-records.ts'

const now = new Date(2026, 11, 22, 20, 0).getTime()
const at = (day: number, hour: number, minute = 0) =>
  new Date(2026, 11, day, hour, minute).getTime()

test('the next try is named by its day and time', () => {
  expect(improveTryWords(at(22, 23, 5), now, 'ru')).toBe('сегодня в 23:05')
  expect(improveTryWords(at(23, 14, 20), now, 'ru')).toBe('завтра в 14:20')
  expect(improveTryWords(at(24, 14, 20), now, 'ru')).toBe('24 декабря в 14:20')
  expect(improveTryWords(at(23, 14, 20), now, 'en')).toMatch(/^tomorrow at 2:20\sPM$/)
})

test('a chat is a row with its day, its project and whether it changed', () => {
  const chat = { id: 'a', title: ' ', project: null, updated: at(19, 9), changed: true }
  expect(improveChatRows([chat], now, 'ru')).toEqual([
    { id: 'a', title: 'Без названия', when: '19 дек.', changed: true },
  ])
})

test('the same chat from two computers makes two rows', () => {
  const chat = { id: 'a', title: 'T', state: 'sent' as const, at: at(20, 9) }
  const rows = improveSentRows(
    [
      { ...chat, machine: 'm1' },
      { ...chat, machine: 'm2', state: 'sending', at: null },
    ],
    now,
    'ru',
  )
  expect(rows).toEqual([
    { id: 'm1/a', title: 'T', state: 'sent', when: '20 декабря' },
    { id: 'm2/a', title: 'T', state: 'sending' },
  ])
})
