// When the agent last spoke or did something (#1223): the last answer or part of the work of a
// chat says it — «28 минут назад · 10:37» — so a chat opened again tells how old it is. The same
// words on every client.
import { dateFormat } from '../date-format.ts'
import { pluralForm } from './plural.ts'
import type { MessageRec } from './records.ts'
import { foldChat, type Turn } from './turns.ts'

/**
 * «5 минут назад», «вчера», «12 дней назад» (R14-08). The words are this formatter's own, the same
 * as Intl.RelativeTimeFormat's (numeric «auto») — the phone app runs on Hermes, which lacks it
 * (R15-05).
 */
export function relativeTime(atMs: number, nowMs: number, locale: string): string {
  const ru = locale.startsWith('ru')
  const min = Math.floor((nowMs - atMs) / 60_000)
  if (min < 1) return ru ? 'только что' : 'just now'
  const h = Math.floor(min / 60)
  if (min < 60) return ago(min, 'minute', ru)
  if (h < 24) return ago(h, 'hour', ru)
  return ago(Math.floor(h / 24), 'day', ru)
}

const RU_FORMS = {
  minute: ['минуту', 'минуты', 'минут'],
  hour: ['час', 'часа', 'часов'],
  day: ['день', 'дня', 'дней'],
} as const

const RU_INDEX = { one: 0, few: 1, many: 2, other: 2 } as const

function ago(n: number, unit: 'minute' | 'hour' | 'day', ru: boolean): string {
  if (unit === 'day' && n === 1) return ru ? 'вчера' : 'yesterday'
  if (unit === 'day' && n === 2 && ru) return 'позавчера'
  if (ru) return `${n} ${RU_FORMS[unit][RU_INDEX[pluralForm(n, 'ru')]]} назад`
  return `${n} ${unit}${n === 1 ? '' : 's'} ago`
}

const DAY = 86_400_000
const startOfDay = (at: number): number => new Date(at).setHours(0, 0, 0, 0)

/** «28 минут назад · 10:37»; of another day — «3 дня назад · 19 дек., 14:02». */
export function momentWords(at: number, now: number, locale: string): string {
  // The machine's clock may be ahead of this device's.
  const then = Math.min(at, now)
  const days = Math.round((startOfDay(now) - startOfDay(then)) / DAY)
  const time = dateFormat(locale, { hour: 'numeric', minute: '2-digit' }).format(then)
  if (days === 0) return `${relativeTime(then, now, locale)} · ${time}`
  // Past a day it is counted by the calendar: beside a date «вчера» is that very day.
  const how =
    now - then < DAY ? relativeTime(then, now, locale) : ago(days, 'day', locale.startsWith('ru'))
  const sameYear = new Date(then).getFullYear() === new Date(now).getFullYear()
  const date = dateFormat(locale, {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  }).format(then)
  // A narrow line breaks around the date, not inside it.
  return `${how} · ${date.replace(/ /g, '\u00a0')}, ${time}`
}

/** The moment of a turn's last sign of the agent; undefined — it has not answered yet. */
export const momentOf = (turn: Pick<Turn, 'lastSign'>, now: number): number | undefined =>
  turn.lastSign?.live ? now : turn.lastSign?.at

/**
 * The moment of the chat's last sign of the agent, from its messages; undefined — there is none
 * after the person's last words, or the chat ends with a compaction, which says its own time.
 */
export function lastMoment(
  messages: MessageRec[],
  live: { running: boolean; waiting: boolean },
  now: number,
): number | undefined {
  // Only the last turn is folded: a long chat is asked this on every tick of its clock.
  const from = messages.reduce((at, m, i) => (m.type === 'user' ? i : at), 0)
  const last = foldChat(messages.slice(from), live)
    .filter((row) => row.kind !== 'context')
    .at(-1)
  return last?.kind === 'turn' ? momentOf(last.turn, now) : undefined
}
