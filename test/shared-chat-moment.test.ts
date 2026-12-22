// When the agent last spoke or did something (#1223): the last answer or part of the work says it.
import { expect, test } from 'vitest'
import {
  foldChat,
  lastMoment,
  momentWords as wordsOf,
  type MessageRec,
  type PartRec,
} from '../src/shared/chat/index.ts'

const MIN = 60_000
/** The words with plain spaces: the date itself is held together by no-break ones. */
const momentWords = (...args: Parameters<typeof wordsOf>) =>
  wordsOf(...args).replace(/\u00a0/g, ' ')
const at = (day: number, h: number, m = 0) => new Date(2026, 11, day, h, m).getTime()
const NOW = at(22, 11, 5)
const user = (id: string, created: number): MessageRec => ({
  type: 'user',
  id,
  text: 'Сделай',
  time: { created },
})
const said = (id: string, created: number, content: PartRec[], completed?: number): MessageRec => ({
  type: 'assistant',
  id,
  content,
  time: { created, ...(completed === undefined ? {} : { completed }) },
})
const shell = (created: number, completed?: number): PartRec => ({
  type: 'tool',
  id: 't',
  name: 'shell',
  state: { status: completed === undefined ? 'running' : 'completed', input: { command: 'ls' } },
  time: { created, ran: created, ...(completed === undefined ? {} : { completed }) },
})
const idle = (created: number): MessageRec => ({
  type: 'idle',
  id: `i${created}`,
  outcome: 'succeeded',
  time: { created },
})
const RUNNING = { running: true, waiting: false }
const OVER = { running: false, waiting: false }

test('today: how long ago and the time', () => {
  expect(momentWords(NOW - 28 * MIN, NOW, 'ru')).toBe('28 минут назад · 10:37')
  expect(momentWords(NOW - 20_000, NOW, 'ru')).toBe('только что · 11:04')
  expect(momentWords(NOW - 28 * MIN, NOW, 'en')).toMatch(/^28 minutes ago · 10:37\sAM$/)
})

test('another day: the date stands before the time, the year only when it is another one', () => {
  expect(momentWords(at(19, 14, 2), NOW, 'ru')).toBe('3 дня назад · 19 дек., 14:02')
  expect(momentWords(new Date(2025, 10, 30, 9, 5).getTime(), NOW, 'ru')).toMatch(
    /^387 дней назад · 30 нояб\. 2025 г\., 9:05$/,
  )
  expect(momentWords(at(21, 23, 0), NOW, 'ru')).toBe('12 часов назад · 21 дек., 23:00')
})

test('a narrow line does not break inside the date', () => {
  expect(wordsOf(at(19, 14, 2), NOW, 'ru')).toContain('19\u00a0дек., 14:02')
})

test('«yesterday» is the calendar’s: 47 hours ago is the day before it', () => {
  expect(momentWords(at(21, 9, 0), NOW, 'ru')).toBe('вчера · 21 дек., 9:00')
  expect(momentWords(at(20, 12, 5), NOW, 'ru')).toBe('позавчера · 20 дек., 12:05')
})

test('a machine’s clock ahead of the phone’s is not a time to come', () => {
  expect(momentWords(NOW + 2 * MIN, NOW, 'ru')).toBe('только что · 11:05')
})

test('a finished turn is told by its end, a new request without an answer by nothing', () => {
  const done = [user('u1', 0), said('a1', 10, [{ type: 'text', text: 'Готово' }], 900), idle(1000)]
  expect(lastMoment(done, OVER, 5000)).toBe(1000)
  expect(lastMoment([...done, user('u2', 2000)], RUNNING, 5000)).toBeUndefined()
  expect(lastMoment([], OVER, 5000)).toBeUndefined()
})

test('while a command runs, the moment is when it began — not now', () => {
  const chat = [
    user('u1', 0),
    said('a1', 10, [shell(20, 50)], 60),
    said('a2', 70, [{ type: 'text', text: 'Проверяю' }, shell(80)]),
  ]
  expect(lastMoment(chat, RUNNING, 5000)).toBe(80)
})

test('while the model writes, the moment is now; left unfinished by a stopped turn it is not', () => {
  const chat = [user('u1', 0), said('a1', 10, [{ type: 'reasoning', text: 'Хм', streaming: true }])]
  expect(lastMoment(chat, RUNNING, 5000)).toBe(5000)
  expect(lastMoment([...chat, idle(300)], OVER, 5000)).toBe(300)
})

test('a compaction after the turn says its own time', () => {
  const chat: MessageRec[] = [
    user('u1', 0),
    said('a1', 10, [{ type: 'text', text: 'Готово' }], 900),
    { type: 'compaction', id: 'c1', status: 'completed', time: { created: 1000 } },
  ]
  expect(lastMoment(chat, OVER, 5000)).toBeUndefined()
})

test('the fold carries the same moment', () => {
  const rows = foldChat([user('u1', 0), said('a1', 10, [shell(20, 50)], 60)], OVER)
  expect(rows[0]).toMatchObject({ turn: { lastSign: { at: 60 } } })
})
