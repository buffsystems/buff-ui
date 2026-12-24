// What the choice of a chat's icon and the filter by it say (#1241), one wording on every client.
import type { Locale } from '../locale.ts'
import type { ChatIconColor } from './chat-icon.ts'

const WORDS = {
  title: ['Иконка чата', 'Chat icon'],
  change: ['Сменить иконку', 'Change icon'],
  emoji: ['Эмодзи', 'Emoji'],
  icons: ['Иконки', 'Icons'],
  recent: ['Недавние', 'Recent'],
  searchEmoji: ['Найти эмодзи', 'Find an emoji'],
  searchIcons: ['Найти иконку', 'Find an icon'],
  color: ['Цвет иконки', 'Icon colour'],
  none: ['Без иконки', 'No icon'],
  reset: ['Вернуть обычную', 'Usual icon'],
  nothing: ['Ничего не найдено', 'Nothing found'],
  loading: ['Загрузка…', 'Loading…'],
  filter: ['Найти по иконке', 'Find by icon'],
  filterOff: ['Показать все чаты', 'Show all chats'],
  found: ['Чаты с иконкой', 'Chats with the icon'],
} as const satisfies Record<string, readonly [string, string]>

export type ChatIconWord = keyof typeof WORDS

export const chatIconWords =
  (locale: Locale) =>
  (key: ChatIconWord): string =>
    WORDS[key][locale === 'en' ? 1 : 0]

const COLORS: Record<ChatIconColor, readonly [string, string]> = {
  orange: ['Оранжевый', 'Orange'],
  yellow: ['Жёлтый', 'Yellow'],
  cyan: ['Бирюзовый', 'Cyan'],
  green: ['Зелёный', 'Green'],
  red: ['Красный', 'Red'],
  pink: ['Розовый', 'Pink'],
  blue: ['Синий', 'Blue'],
  purple: ['Фиолетовый', 'Purple'],
  gray: ['Серый', 'Gray'],
}

export const chatIconColor = (color: ChatIconColor, locale: Locale): string =>
  COLORS[color][locale === 'en' ? 1 : 0]
