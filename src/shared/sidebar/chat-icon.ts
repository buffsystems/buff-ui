// A chat's own icon (#1241): an emoji, a Lucide icon in one of the palette's colours, or none at
// all — in place of the stock one. Pure: every client keeps, compares and filters by the same
// value; what draws it is each client's own.

/** The colours an icon may take, in the picker's order: the palette of avatars and projects. */
export const CHAT_ICON_COLORS = [
  'orange',
  'yellow',
  'cyan',
  'green',
  'red',
  'pink',
  'blue',
  'purple',
  'gray',
] as const
export type ChatIconColor = (typeof CHAT_ICON_COLORS)[number]

export type ChatIcon =
  | { type: 'emoji'; emoji: string }
  /** `name` — Lucide's own, `Rocket`; a client whose set lacks it draws a dot of the colour. */
  | { type: 'lucide'; name: string; color: ChatIconColor }
  /** The person took the icon away: the place stays empty while the chat rests. */
  | { type: 'none' }

/** Two chats with one icon share the key: what the filter groups by. */
export const chatIconKey = (icon: ChatIcon): string =>
  icon.type === 'emoji'
    ? `emoji:${icon.emoji}`
    : icon.type === 'lucide'
      ? `lucide:${icon.name}:${icon.color}`
      : 'none'

/** An icon the filter offers, and how many chats carry it. */
export interface UsedIcon {
  key: string
  icon: ChatIcon
  count: number
}

/** The icons in use, the most used first; a chat with none taken away is not an icon to look for. */
export function usedChatIcons(chats: readonly { icon?: ChatIcon }[]): UsedIcon[] {
  const used = new Map<string, UsedIcon>()
  for (const { icon } of chats) {
    if (!icon || icon.type === 'none') continue
    const key = chatIconKey(icon)
    const known = used.get(key)
    if (known) known.count++
    else used.set(key, { key, icon, count: 1 })
  }
  return [...used.values()].sort((a, b) => b.count - a.count || a.key.localeCompare(b.key))
}

/** One thing to pick: an emoji or a Lucide name, with the words it is found by. */
export interface IconChoice {
  id: string
  /** What an emoji is called, in the language asked for; a Lucide icon goes by its id. */
  name?: string
  /** In both languages, lower case, without «ё», by spaces. */
  words: string
}

/** What there is to pick: it comes with the picker, not with the page. */
export interface ChatIconChoices {
  emoji: { title: string; items: IconChoice[] }[]
  icons: IconChoice[]
}

/** Which of the icons picked lately (#1263) a tab of the picker shows, the last one first. */
export const recentIcons = (
  recent: readonly ChatIcon[] | undefined,
  tab: 'emoji' | 'icons',
): ChatIcon[] =>
  (recent ?? []).filter(({ type }) => type === (tab === 'emoji' ? 'emoji' : 'lucide'))

const plain = (text: string): string => text.toLowerCase().replaceAll('ё', 'е')

/** The choices a query finds: every word of it begins a word of the choice. */
export function findIconChoices<C extends IconChoice>(choices: readonly C[], query: string): C[] {
  const asked = plain(query).trim().split(/\s+/).filter(Boolean)
  if (!asked.length) return [...choices]
  return choices.filter(({ id, words }) => {
    const own = `${id.toLowerCase()} ${words}`.split(' ')
    return asked.every((word) => own.some((w) => w.startsWith(word)))
  })
}
