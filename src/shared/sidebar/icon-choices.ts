// What a chat's icon is picked from (#1241): every emoji by its groups and every Lucide icon, with
// the words they are found by. Heavy: a client loads this module with the picker, not with the app.
import type { Locale } from '../locale.ts'
import type { ChatIconChoices, IconChoice } from './chat-icon.ts'
import { EMOJI } from './icon-data/emoji.ts'
import { LUCIDE } from './icon-data/lucide.ts'

const choice = (line: string): IconChoice => {
  const at = line.indexOf(' ')
  return { id: line.slice(0, at), words: line.slice(at + 1) }
}
/** `🚀 ракета|rocket|взлет …`: the name in both languages, then the other words. */
const emojiChoice = (line: string, locale: Locale): IconChoice => {
  const { id, words } = choice(line)
  const [ru = '', en = ''] = words.split('|')
  return {
    id,
    name: locale === 'en' ? en || ru : ru,
    words: words
      .toLowerCase()
      .replaceAll('ё', 'е')
      .split(/[^\p{L}\p{N}]+/u)
      .filter(Boolean)
      .join(' '),
  }
}

export function chatIconChoices(locale: Locale): ChatIconChoices {
  const emoji = EMOJI.trim()
    .split('\n# ')
    .map((group) => {
      const [title = '', ...items] = group.replace(/^# /, '').split('\n')
      return {
        title: title.split(' | ')[locale === 'en' ? 1 : 0] ?? title,
        items: items.map((line) => emojiChoice(line, locale)),
      }
    })
  return { emoji, icons: LUCIDE.trim().split('\n').map(choice) }
}
