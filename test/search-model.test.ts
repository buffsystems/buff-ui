// The chat search as data (#1032): what is listed before typing and for a query, how the found
// words are marked, and how a row says its day.
import { describe, expect, it } from 'vitest'
import {
  leadToMatch,
  markWords,
  moreMatches,
  plain,
  searchCount,
  searchDay,
  searchGroups,
  type SearchChat,
  type SearchHit,
} from '../src/shared/search/index.ts'

const chat = (id: string, title: string, updated: number, project?: string): SearchChat => ({
  id,
  title,
  updated,
  ...(project ? { projectId: project, project } : {}),
})
const chats = [
  chat('a', 'Меню кафе', 3, 'Кафе'),
  chat('b', 'План поездки', 5),
  chat('c', 'Заметки про меню', 4),
  chat('d', 'поездка в Казань', 1),
]
const projects = [
  { id: 'p1', name: 'Кафе' },
  { id: 'p2', name: 'Поездки' },
]
const actions = [
  { id: 'newChat', label: 'Новый чат', lead: true },
  { id: 'settings', label: 'Настройки', keywords: ['тема'] },
]
const hit = (chatId: string, message: string, more = 0): SearchHit => ({
  chat: chatId,
  message,
  title: `chat ${chatId}`,
  role: 'user',
  time: 7,
  before: 'до ',
  match: 'меню',
  after: ' после',
  more,
})

describe('markWords', () => {
  it('marks every place a word of the query stands, whatever the case', () => {
    expect(markWords('Меню и меню', ['меню'])).toEqual([
      { text: 'Меню', strong: true },
      { text: ' и ' },
      { text: 'меню', strong: true },
    ])
  })
  it('«ё» and «е» are one letter; the text keeps its own spelling', () => {
    expect(markWords('Счёт', ['счет'])).toEqual([{ text: 'Счёт', strong: true }])
  })
  it('a text with no match is one plain piece; an empty one has none', () => {
    expect(markWords('План', ['меню'])).toEqual([{ text: 'План' }])
    expect(markWords('', ['меню'])).toEqual([])
  })
})

describe('leadToMatch', () => {
  it('a found part far from the start of a long title: the start gives way', () => {
    const marks = markWords('Очень длинное название чата про детское меню и аллергены', ['меню'])
    expect(leadToMatch(marks)).toEqual([
      { text: '…чата про детское ' },
      { text: 'меню', strong: true },
      { text: ' и аллергены' },
    ])
  })
  it('a title whose match is near its start, or with none, stays whole', () => {
    const near = markWords('Новое меню на осень', ['меню'])
    expect(leadToMatch(near)).toBe(near)
    const none = markWords('Очень длинное название чата про что-то совсем другое', ['меню'])
    expect(leadToMatch(none)).toBe(none)
  })
})

describe('searchGroups', () => {
  it('before typing: the leading action, the chats touched last, the projects', () => {
    const groups = searchGroups({ query: ' ', chats, projects, actions })
    expect(groups.map((g) => g.id)).toEqual(['start', 'recent', 'projects'])
    expect(groups[0]!.rows.map((r) => r.id)).toEqual(['newChat'])
    expect(groups[1]!.rows.map((r) => r.id)).toEqual(['b', 'c', 'a', 'd'])
    expect(groups[1]!.more).toBe(false)
  })

  it('a query: titles that start with it first, then a word, then inside; newest within a rank', () => {
    const groups = searchGroups({ query: 'поезд', chats, projects, actions })
    const found = groups.find((g) => g.id === 'chats')!
    expect(found.rows.map((r) => r.id)).toEqual(['d', 'b'])
    expect(groups.find((g) => g.id === 'projects')!.rows.map((r) => r.id)).toEqual(['p2'])
    expect(groups.some((g) => g.id === 'start' || g.id === 'recent')).toBe(false)
  })

  it('a chat row carries its marked title, its project and its time', () => {
    const [row] = searchGroups({ query: 'меню', chats, projects }).find(
      (g) => g.id === 'chats',
    )!.rows
    expect(row).toEqual({
      kind: 'chat',
      key: 'chat:a',
      id: 'a',
      projectId: 'Кафе',
      title: [{ text: 'Меню', strong: true }, { text: ' кафе' }],
      place: 'Кафе',
      time: 3,
    })
  })

  it('message matches follow, without the chats already found by title', () => {
    const groups = searchGroups({
      query: 'меню',
      chats,
      projects,
      hits: [hit('a', 'm1'), hit('b', 'm2', 2)],
      hitsMore: true,
    })
    const messages = groups.find((g) => g.id === 'messages')!
    expect(messages.rows).toHaveLength(1)
    expect(messages.rows[0]).toMatchObject({ kind: 'message', id: 'm2', chat: 'b', more: 2 })
    expect(plain((messages.rows[0] as { snippet: { text: string }[] }).snippet)).toBe(
      'до меню после',
    )
    expect(messages.more).toBe(true)
  })

  it('an action is found by its keywords and stands before the messages; the row says why', () => {
    const groups = searchGroups({ query: 'тем', chats, projects, actions, hits: [hit('b', 'm')] })
    expect(groups.map((g) => g.id)).toEqual(['actions', 'messages'])
    expect(groups[0]!.rows[0]).toMatchObject({
      label: [{ text: 'Настройки' }],
      why: [{ text: 'тем', strong: true }, { text: 'а' }],
    })
    const byLabel = searchGroups({ query: 'настр', chats, projects, actions })[0]!.rows[0]
    expect(byLabel).not.toHaveProperty('why')
  })

  it('a long group is cut, says there is more, and grows by what is shown', () => {
    const many = Array.from({ length: 20 }, (_, i) => chat(`n${i}`, `меню ${i}`, i))
    const first = searchGroups({ query: 'меню', chats: many, projects: [] })[0]!
    expect([first.rows.length, first.more]).toEqual([8, true])
    const grown = searchGroups({
      query: 'меню',
      chats: many,
      projects: [],
      shown: { chats: 24 },
    })[0]!
    expect([grown.rows.length, grown.more]).toEqual([20, false])
    expect(searchCount([first, grown])).toBe(28)
  })

  it('a chat’s own icon stands in its rows, found by its name or by what was said (#1241)', () => {
    const icon = { type: 'emoji', emoji: '🔥' } as const
    const marked = chats.map((c) => (c.id === 'a' ? { ...c, icon } : c))
    const rows = (query: string, hits: SearchHit[] = []) =>
      searchGroups({ query, chats: marked, projects: [], hits }).flatMap((g) => g.rows)
    expect(rows('меню кафе')[0]).toMatchObject({ kind: 'chat', id: 'a', icon })
    const hit = { chat: 'a', message: 'm', title: 'Меню кафе', role: 'user', time: 1 } as const
    const found = { ...hit, before: '', match: 'суп', after: '', more: 0 }
    expect(rows('суп', [found])[0]).toMatchObject({ kind: 'message', chat: 'a', icon })
  })

  it('nothing matches — no group', () => {
    expect(searchGroups({ query: 'zzz', chats, projects, actions })).toEqual([])
  })
})

describe('searchDay', () => {
  const now = new Date(2026, 10, 30, 15).getTime()
  it('today, yesterday, a day of this year, a day of another year', () => {
    expect(searchDay(new Date(2026, 10, 30, 1).getTime(), now, 'ru')).toBe('Сегодня')
    expect(searchDay(new Date(2026, 10, 29, 23).getTime(), now, 'en')).toBe('Yesterday')
    expect(searchDay(new Date(2026, 10, 12).getTime(), now, 'ru')).toBe('12 ноя')
    expect(searchDay(new Date(2026, 10, 12).getTime(), now, 'en')).toBe('Nov 12')
    expect(searchDay(new Date(2025, 4, 3).getTime(), now, 'ru')).toBe('3 мая 2025')
    expect(searchDay(new Date(2025, 4, 3).getTime(), now, 'en')).toBe('May 3, 2025')
  })
})

describe('moreMatches', () => {
  it('counts in the language, and says nothing for none', () => {
    expect([0, 1, 3, 5].map((n) => moreMatches(n, 'ru'))).toEqual([
      '',
      'ещё 1 совпадение',
      'ещё 3 совпадения',
      'ещё 5 совпадений',
    ])
    expect([1, 2].map((n) => moreMatches(n, 'en'))).toEqual(['1 more match', '2 more matches'])
  })
})
