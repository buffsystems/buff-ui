/*
  What a computer tells about the chats that can be handed over (#1237), as every client draws it:
  the window, the web and the phone get the same records and must say the same about them.
*/
import type { ImproveChat, ImproveSentChat } from './improve-model.ts'
import type { Locale } from './locale.ts'
import { changedWords } from './sidebar/menu.ts'

/** A chat that can be handed over, as the computer names it. */
export interface ImproveChatRecord {
  readonly id: string
  readonly title: string
  readonly project: string | null
  /** When it was last written in. */
  readonly updated: number
  readonly changed: boolean
}

/** A chat handed over, on its way or waiting for the next try. */
export interface ImproveSentRecord {
  readonly id: string
  /** The computer it went from: an account may have several. */
  readonly machine: string
  readonly title: string
  readonly state: ImproveSentChat['state']
  /** `sent`: when it was accepted; `waiting`: when the next try is. */
  readonly at: number | null
}

const day = (at: number, now: number, locale: Locale) =>
  new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    ...(new Date(at).getFullYear() === new Date(now).getFullYear() ? {} : { year: 'numeric' }),
  }).format(at)

/** «завтра в 14:20»: when the next try is. */
export function improveTryWords(at: number, now: number, locale: Locale): string {
  const midnight = new Date(now)
  const days = [1, 2].map((ahead) =>
    new Date(midnight.getFullYear(), midnight.getMonth(), midnight.getDate() + ahead).getTime(),
  )
  const [today, tomorrow] = locale === 'en' ? ['today', 'tomorrow'] : ['сегодня', 'завтра']
  const which = at < days[0]! ? today : at < days[1]! ? tomorrow : day(at, now, locale)
  const time = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }).format(at)
  return `${which} ${locale === 'en' ? 'at' : 'в'} ${time}`
}

const named = (title: string, locale: Locale) =>
  title.trim() || (locale === 'en' ? 'Untitled' : 'Без названия')

export const improveChatRows = (
  chats: readonly ImproveChatRecord[],
  now: number,
  locale: Locale,
): ImproveChat[] =>
  chats.map((chat) => ({
    id: chat.id,
    title: named(chat.title, locale),
    when: changedWords(chat.updated, now, locale),
    ...(chat.project ? { project: chat.project } : {}),
    ...(chat.changed ? { changed: true } : {}),
  }))

/** The same chat can be handed over from two computers: a row is named by both. */
export const improveSentId = (chat: Pick<ImproveSentRecord, 'id' | 'machine'>): string =>
  `${chat.machine}/${chat.id}`

export const improveSentRows = (
  chats: readonly ImproveSentRecord[],
  now: number,
  locale: Locale,
): ImproveSentChat[] =>
  chats.map((chat) => ({
    id: improveSentId(chat),
    title: named(chat.title, locale),
    state: chat.state,
    ...(chat.at === null
      ? {}
      : {
          when:
            chat.state === 'waiting'
              ? improveTryWords(chat.at, now, locale)
              : day(chat.at, now, locale),
        }),
  }))
