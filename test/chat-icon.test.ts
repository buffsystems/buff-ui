import { describe, expect, it } from 'vitest'
import { chatIconChoices } from '../src/shared/sidebar/icon-choices.ts'
import { avatarColors } from '../src/tokens/tokens.ts'
import {
  CHAT_ICON_COLORS,
  chatIconKey,
  findIconChoices,
  usedChatIcons,
  type ChatIcon,
} from '../src/shared/sidebar/menu.ts'

const fire: ChatIcon = { type: 'emoji', emoji: '🔥' }
const bug: ChatIcon = { type: 'lucide', name: 'Bug', color: 'red' }

describe('icons in use (#1241)', () => {
  it('counts the chats of each icon, the most used first; «no icon» is nothing to look for', () => {
    expect(
      usedChatIcons([
        { icon: bug },
        {},
        { icon: fire },
        { icon: { type: 'none' } },
        { icon: fire },
      ]),
    ).toEqual([
      { key: 'emoji:🔥', icon: fire, count: 2 },
      { key: 'lucide:Bug:red', icon: bug, count: 1 },
    ])
  })

  it('the colours are the palette’s, each drawn by its token', () => {
    expect([...CHAT_ICON_COLORS]).toEqual([...avatarColors])
  })

  it('one picture in two colours is two icons', () => {
    expect(chatIconKey(bug)).not.toBe(chatIconKey({ ...bug, color: 'blue' }))
  })
})

describe('what there is to pick (#1241)', () => {
  const { emoji, icons } = chatIconChoices('ru')
  const every = emoji.flatMap((group) => group.items)
  const found = (list: typeof every, query: string) => findIconChoices(list, query).map((c) => c.id)

  it('every emoji and icon once, each with words', () => {
    for (const list of [every, icons]) {
      expect(new Set(list.map((c) => c.id)).size).toBe(list.length)
      expect(list.filter((c) => !c.id || !c.words)).toEqual([])
    }
    expect(every.length).toBeGreaterThan(1500)
    expect(icons.length).toBeGreaterThan(1500)
  })

  it('found by words of either language, by their beginnings, «ё» or «е»', () => {
    expect(found(every, 'ракета')).toContain('🚀')
    expect(found(every, 'rocket')).toContain('🚀')
    expect(found(every, 'взлёт')).toContain('🚀')
    expect(found(icons, 'раке')).toContain('Rocket')
    expect(found(icons, 'message circle')).toContain('MessageCircle')
    expect(found(icons, 'звёздоч')).toContain('Asterisk')
    expect(found(icons, 'ъъъ')).toEqual([])
  })

  it('an emoji is called by its own name, not by the words it is found by', () => {
    const name = (locale: 'ru' | 'en') =>
      chatIconChoices(locale)
        .emoji.flatMap((group) => group.items)
        .find((item) => item.id === '🚀')?.name
    expect(name('ru')).toBe('ракета')
    expect(name('en')).toBe('rocket')
  })

  it('the groups are named in the language on screen', () => {
    expect(emoji[0]?.title).toBe('Смайлики и эмоции')
    expect(chatIconChoices('en').emoji[0]?.title).toBe('Smileys & emotion')
  })
})
