/*
  The words of the chat search (#1032), the same in every client, and its dates. Written out
  without Intl: the phone runs on Hermes.
*/
import type { Locale } from '../locale.ts'
import { pluralForm } from '../chat/plural.ts'
import type { SearchGroupId } from './model.ts'

const WORDS = {
  ru: {
    title: 'Поиск',
    placeholder: 'Поиск по чатам и проектам',
    newChat: 'Новый чат',
    recent: 'Недавние чаты',
    chats: 'Чаты',
    projects: 'Проекты',
    messages: 'В сообщениях',
    actions: 'Действия',
    searching: 'Ищем в сообщениях…',
    nothing: 'Ничего не найдено',
    nothingHint: 'Попробуйте другие слова',
    unavailable: 'Поиск по сообщениям недоступен',
    unavailableHint: 'В названиях чатов и проектов совпадений нет',
    more: 'Показать ещё',
    you: 'Вы',
    answer: 'Ассистент',
    today: 'Сегодня',
    yesterday: 'Вчера',
    untitled: 'Без названия',
    clear: 'Очистить',
    close: 'Закрыть',
    back: 'Назад',
    keyMove: 'выбрать',
    keyOpen: 'открыть',
    keyClose: 'закрыть',
    found: 'Найдено: {n}',
    emptyPlace: 'Чатов пока нет',
    emptyPlaceHint: 'Начните новый чат — он появится здесь',
  },
  en: {
    title: 'Search',
    placeholder: 'Search chats and projects',
    newChat: 'New chat',
    recent: 'Recent chats',
    chats: 'Chats',
    projects: 'Projects',
    messages: 'In messages',
    actions: 'Actions',
    searching: 'Searching messages…',
    nothing: 'Nothing found',
    nothingHint: 'Try other words',
    unavailable: 'Message search is unavailable',
    unavailableHint: 'No matches in chat and project names',
    more: 'Show more',
    you: 'You',
    answer: 'Assistant',
    today: 'Today',
    yesterday: 'Yesterday',
    untitled: 'Untitled',
    clear: 'Clear',
    close: 'Close',
    back: 'Back',
    keyMove: 'select',
    keyOpen: 'open',
    keyClose: 'close',
    found: 'Found: {n}',
    emptyPlace: 'No chats yet',
    emptyPlaceHint: 'Start a new chat — it will show up here',
  },
} as const

export type SearchWords = { [K in keyof (typeof WORDS)['ru']]: string }

export const searchWords = (locale: Locale): SearchWords => WORDS[locale]

/** A group's heading; `start` has none. */
export function groupTitle(id: SearchGroupId, words: SearchWords): string | undefined {
  return id === 'start' ? undefined : words[id]
}

const MORE = {
  ru: { one: 'ещё {n} совпадение', few: 'ещё {n} совпадения', many: 'ещё {n} совпадений' },
  en: { one: '{n} more match', other: '{n} more matches' },
} as const

/** «ещё 3 совпадения» — nothing when the chat holds no other match. */
export function moreMatches(n: number, locale: Locale): string {
  if (n <= 0) return ''
  const forms: Partial<Record<string, string>> = MORE[locale]
  const text = forms[pluralForm(n, locale)] ?? forms.other ?? forms.many ?? ''
  return text.replace('{n}', String(n))
}

const MONTHS = {
  ru: ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
} as const

const dayStart = (time: number): number => {
  const d = new Date(time)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
}

/** When a chat was last touched, as a row says it: «Сегодня», «Вчера», «12 ноя», «12 ноя 2025». */
export function searchDay(time: number, now: number, locale: Locale): string {
  const words = WORDS[locale]
  const days = Math.round((dayStart(now) - dayStart(time)) / 86_400_000)
  if (days <= 0) return words.today
  if (days === 1) return words.yesterday
  const d = new Date(time)
  const month = MONTHS[locale][d.getMonth()]!
  const day = locale === 'ru' ? `${d.getDate()} ${month}` : `${month} ${d.getDate()}`
  if (d.getFullYear() === new Date(now).getFullYear()) return day
  return locale === 'ru' ? `${day} ${d.getFullYear()}` : `${day}, ${d.getFullYear()}`
}
