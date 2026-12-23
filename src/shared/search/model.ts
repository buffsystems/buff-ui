/*
  The one chat search of every Buff client (#1032), as data: what the search lists before a word
  is typed and for a query — chats by title, projects by name, the place's matches inside
  messages, the client's own actions. Pure: the dialog (web, window) and the screen (phone) only
  draw the groups.
*/

import type { ChatIcon } from '../sidebar/chat-icon.ts'

/** A piece of a row's text; `strong` — the found part. */
export interface Mark {
  text: string
  strong?: boolean
}

export interface SearchChat {
  id: string
  /** Empty — the chat has no title yet. */
  title: string
  /** The chat's project: its id and the name a row shows. Absent — a chat outside projects. */
  projectId?: string | null
  project?: string
  updated: number
  /** The person's own icon (#1241), drawn in place of the row's. */
  icon?: ChatIcon
}

export interface SearchProject {
  id: string
  name: string
}

export interface SearchAction {
  id: string
  label: string
  /** More words the query may match: «тема» finds the settings. */
  keywords?: string[]
  /** Listed before anything is typed: «Новый чат». */
  lead?: boolean
}

/** A match inside a message, as the place cut it: the words around the match. */
export interface SearchHit {
  chat: string
  message: string
  title: string
  projectId?: string | null
  project?: string
  role: 'user' | 'assistant'
  time: number
  before: string
  match: string
  after: string
  /** More messages of the same chat hold the query. */
  more: number
}

export type SearchRow =
  | {
      kind: 'action'
      key: string
      id: string
      label: Mark[]
      /** The action's other word the query matched, when its label does not hold it. */
      why?: Mark[]
    }
  | {
      kind: 'chat'
      key: string
      id: string
      projectId: string | null
      title: Mark[]
      place: string
      time: number
      icon?: ChatIcon
    }
  | { kind: 'project'; key: string; id: string; title: Mark[] }
  | {
      kind: 'message'
      key: string
      /** The message. */
      id: string
      chat: string
      projectId: string | null
      title: string
      place: string
      time: number
      role: 'user' | 'assistant'
      snippet: Mark[]
      more: number
      icon?: ChatIcon
    }

/** `start` — what is offered before typing (no heading); the rest are headed groups. */
export type SearchGroupId = 'start' | 'recent' | 'chats' | 'projects' | 'actions' | 'messages'

export interface SearchGroup {
  id: SearchGroupId
  rows: SearchRow[]
  /** There are more rows than shown: «Показать ещё». */
  more: boolean
}

/** Shorter than this the place answers nothing: message text is not asked for. */
export const SEARCH_FROM = 2
/** The place is asked once the person pauses: every letter is not a question. */
export const SEARCH_PAUSE_MS = 250
/** How many message matches one question brings (the place allows at most 50). */
export const SEARCH_PAGE = 20
export const SEARCH_RECENT = 8
export const SEARCH_RECENT_PROJECTS = 5
/** Rows of a group shown at first, and how many «Показать ещё» adds. */
export const SEARCH_GROUP = 8

/** Letters as the search compares them: no case, «ё» as «е». One sign stays one sign. */
const fold = (text: string): string =>
  Array.from(text, (sign) => {
    const low = sign.toLowerCase()
    return low.length === sign.length ? (low === 'ё' ? 'е' : low) : sign
  }).join('')

/** The query as words. */
export const searchTerms = (query: string): string[] => fold(query).split(/\s+/).filter(Boolean)

/** The text in pieces, every place a word of the query stands marked. */
export function markWords(text: string, terms: readonly string[]): Mark[] {
  if (!text) return []
  const hay = fold(text)
  const hit = new Array<boolean>(text.length).fill(false)
  for (const term of terms) {
    if (!term) continue
    for (let at = hay.indexOf(term); at !== -1; at = hay.indexOf(term, at + term.length))
      hit.fill(true, at, at + term.length)
  }
  const marks: Mark[] = []
  let from = 0
  for (let i = 1; i <= text.length; i++) {
    if (i < text.length && hit[i] === hit[from]) continue
    marks.push(
      hit[from] ? { text: text.slice(from, i), strong: true } : { text: text.slice(from, i) },
    )
    from = i
  }
  return marks
}

/** How much of a long title stays before its first found part. */
const LEAD = 24

/**
 * A long title whose found part stands far from its start: the start gives way («…про детское
 * меню»), so a row cut at its end still shows why it is listed.
 */
export function leadToMatch(marks: Mark[], lead = LEAD): Mark[] {
  const first = marks[0]
  if (!first || first.strong || marks.length < 2 || first.text.length <= lead) return marks
  const tail = first.text.slice(-lead)
  const word = tail.indexOf(' ')
  return [{ text: `…${word === -1 ? tail : tail.slice(word + 1)}` }, ...marks.slice(1)]
}

/** 0 — the text starts with the query, 1 — a word of it does, 2 — it is inside; null — no match. */
function rank(text: string, terms: readonly string[]): number | null {
  const hay = fold(text)
  if (!terms.every((term) => hay.includes(term))) return null
  const first = terms[0]!
  if (hay.startsWith(first)) return 0
  return wordStarts(hay, first) ? 1 : 2
}

/** A letter or a digit. Told without `\p{…}`: the phone's engine (Hermes) may not have it. */
const inWord = (sign: string): boolean =>
  sign.toLowerCase() !== sign.toUpperCase() || (sign >= '0' && sign <= '9')

/** Whether a word of the text starts with the term. */
function wordStarts(hay: string, term: string): boolean {
  for (let at = hay.indexOf(term); at !== -1; at = hay.indexOf(term, at + 1))
    if (at === 0 || !inWord(hay[at - 1]!)) return true
  return false
}

/** The items the query matches: the best rank first, the given order within a rank. */
function ranked<T>(items: readonly T[], text: (item: T) => string, terms: readonly string[]): T[] {
  return items
    .flatMap((item, at) => {
      const score = rank(text(item), terms)
      return score === null ? [] : [{ item, score, at }]
    })
    .sort((a, b) => a.score - b.score || a.at - b.at)
    .map((found) => found.item)
}

export interface SearchInput {
  query: string
  chats: readonly SearchChat[]
  projects: readonly SearchProject[]
  actions?: readonly SearchAction[]
  /** What the place found inside messages for this query, pages joined. */
  hits?: readonly SearchHit[]
  /** The place has more matches than `hits`. */
  hitsMore?: boolean
  /** How many chats and projects a query shows (grows by «Показать ещё»). */
  shown?: { chats?: number; projects?: number }
}

function cut(id: SearchGroupId, rows: SearchRow[], limit: number, more = false): SearchGroup[] {
  return rows.length ? [{ id, rows: rows.slice(0, limit), more: more || rows.length > limit }] : []
}

/** The groups of the search, in the order they are listed; a group with no row is left out. */
export function searchGroups(input: SearchInput): SearchGroup[] {
  const terms = searchTerms(input.query)
  const newest = [...input.chats].sort((a, b) => b.updated - a.updated)
  const actions = input.actions ?? []
  const chat = (c: SearchChat): SearchRow => ({
    kind: 'chat',
    key: `chat:${c.id}`,
    id: c.id,
    projectId: c.projectId ?? null,
    title: leadToMatch(markWords(c.title, terms)),
    place: c.project ?? '',
    time: c.updated,
    ...(c.icon ? { icon: c.icon } : {}),
  })
  const project = (p: SearchProject): SearchRow => ({
    kind: 'project',
    key: `project:${p.id}`,
    id: p.id,
    title: markWords(p.name, terms),
  })
  const action = (a: SearchAction): SearchRow => {
    const label = markWords(a.label, terms)
    // Found by another word of its own: that word is shown, or the row gives no reason.
    const other = label.some((mark) => mark.strong)
      ? undefined
      : (a.keywords ?? [])
          .map((word) => markWords(word, terms))
          .find((m) => m.some((x) => x.strong))
    return {
      kind: 'action',
      key: `action:${a.id}`,
      id: a.id,
      label,
      ...(other ? { why: other } : {}),
    }
  }
  if (!terms.length)
    return [
      ...cut('start', actions.filter((a) => a.lead).map(action), Infinity),
      ...cut('recent', newest.slice(0, SEARCH_RECENT).map(chat), SEARCH_RECENT),
      ...cut(
        'projects',
        input.projects.slice(0, SEARCH_RECENT_PROJECTS).map(project),
        SEARCH_RECENT_PROJECTS,
      ),
    ]
  const titled = ranked(newest, (c) => c.title, terms)
  const named = new Set(titled.map((c) => c.id))
  const icons = new Map(input.chats.map((c) => [c.id, c.icon]))
  // A chat found by its title is not said twice.
  const messages = (input.hits ?? [])
    .filter((h) => !named.has(h.chat))
    .map((h): SearchRow => ({
      ...(icons.get(h.chat) ? { icon: icons.get(h.chat) } : {}),
      kind: 'message',
      key: `message:${h.chat}:${h.message}`,
      id: h.message,
      chat: h.chat,
      projectId: h.projectId ?? null,
      title: h.title,
      place: h.project ?? '',
      time: h.time,
      role: h.role,
      snippet: [
        ...(h.before ? [{ text: h.before }] : []),
        { text: h.match, strong: true },
        ...(h.after ? [{ text: h.after }] : []),
      ],
      more: h.more,
    }))
  return [
    ...cut('chats', titled.map(chat), input.shown?.chats ?? SEARCH_GROUP),
    ...cut(
      'projects',
      ranked(input.projects, (p) => p.name, terms).map(project),
      input.shown?.projects ?? SEARCH_GROUP,
    ),
    ...cut(
      'actions',
      ranked(actions, (a) => [a.label, ...(a.keywords ?? [])].join(' '), terms).map(action),
      Infinity,
    ),
    ...cut('messages', messages, Infinity, input.hitsMore),
  ]
}

/** How many rows the groups hold: what a screen reader is told. */
export const searchCount = (groups: readonly SearchGroup[]): number =>
  groups.reduce((n, group) => n + group.rows.length, 0)

/** A row's marks as one string. */
export const plain = (marks: readonly Mark[]): string => marks.map((m) => m.text).join('')
