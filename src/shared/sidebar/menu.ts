// The one sidebar of every client (#1066): what it lists and in what order. Pure — the web, the
// desktop window and the phone ask this and draw the answer with their own components, so the
// three cannot drift apart. What a section holds is each client's own business; this is the map.

import { dateFormat } from '../date-format.ts'
import type { ChatIcon } from './chat-icon.ts'

export * from './chat-icon.ts'

/**
 * Where the sidebar stands: the web client, the desktop window, or the phone — which shows the
 * menu of what it is paired with (the cloud's web chat, or a computer's Buff Code).
 */
export type SidebarSurface = 'web' | 'window' | 'phone-web' | 'phone-window'

/** The pages and actions of the menu, in the order they are listed. */
export type SidebarItem =
  'search' | 'automations' | 'workflows' | 'results' | 'files' | 'phone' | 'settings' | 'newChat'

/** How the chats are shown: the projects with their chats over the list, or the list alone. */
export type ChatsView = 'projects' | 'recents'

/** The lists under the menu, in order; the account's plate is pinned to the foot. */
export type SidebarList = 'pinned' | 'projects' | 'chats'

const ORDER: readonly SidebarItem[] = [
  'search',
  'automations',
  'workflows',
  'results',
  'files',
  'phone',
  'settings',
  'newChat',
]

/** Pages only the cloud has: what it made and what it keeps. */
const CLOUD_ONLY: ReadonlySet<SidebarItem> = new Set(['results', 'files'])
/** The web chat shows only what the agent made, never the folders (#1133): «Файлы» is the phone's. */
const PHONE_ONLY: ReadonlySet<SidebarItem> = new Set(['files'])
/** Pages only a computer's Buff Code has: its phone pairing and its settings. */
const COMPUTER_ONLY: ReadonlySet<SidebarItem> = new Set(['phone', 'settings'])

const cloud = (surface: SidebarSurface): boolean => surface === 'web' || surface === 'phone-web'

/** The menu's items for a surface, in their one order. */
export function sidebarItems(surface: SidebarSurface): SidebarItem[] {
  return ORDER.filter(
    (item) =>
      (cloud(surface) ? !COMPUTER_ONLY.has(item) : !CLOUD_ONLY.has(item)) &&
      !(surface === 'web' && PHONE_ONLY.has(item)),
  )
}

/**
 * The lists under the menu: the pinned chats first, whatever project they are in (#1241); the
 * projects only in their view; the chats always.
 */
export function sidebarLists(view: ChatsView): SidebarList[] {
  return view === 'projects' ? ['pinned', 'projects', 'chats'] : ['pinned', 'chats']
}

/**
 * The account's plate with the limits is the cloud's: on the web and on a phone that opened the
 * cloud. It is pinned to the sidebar's foot, and a press on it opens the settings.
 */
export const hasAccountPlate = (surface: SidebarSurface): boolean => cloud(surface)

/**
 * What stays in place while the sidebar scrolls: its head (the mark and «свернуть») always, and
 * the account's plate where there is one. Everything between them scrolls as one.
 */
export const pinsFooter = (surface: SidebarSurface): boolean => hasAccountPlate(surface)

/** How the pairing a phone's menu belongs to is doing: said in words and in colour. */
export type PairingState = 'online' | 'connecting' | 'offline'

/** The tone of a pairing's state: green in reach, amber on its way, red out of reach. */
export const pairingTone = (state: PairingState): 'ok' | 'warn' | 'crit' =>
  state === 'online' ? 'ok' : state === 'connecting' ? 'warn' : 'crit'

/** A chat's state as its row's icon says it. */
export type ChatState = 'running' | 'waiting' | 'background' | 'unread' | 'done' | 'error'

export interface SidebarChat {
  id: string
  title: string
  /** When it last changed, ms. */
  changedAt: number
  state?: ChatState
  /** How many background tasks it holds (#1226). */
  backgroundTasks?: number
  /** How many answers came since it was last looked at (#1233). */
  unread?: number
  pinned?: boolean
  /** Its place among the pinned (#1241): the order they were pinned in. */
  pinOrder?: number
  /** The person's own icon (#1241), in place of the stock one. */
  icon?: ChatIcon
  /** Runs by a schedule: listed under «Запланированные». */
  scheduled?: boolean
  project?: string
  /** A run of an automation (#1100): folded into that automation's group. */
  run?: RunOf
}

/** The automation a chat is a run of, as the chat itself remembers it — so the group outlives it. */
export interface RunOf {
  automation: string
  /** The automation's name when the run started. */
  title: string
}

const DAY = 24 * 60 * 60 * 1000
const startOfDay = (at: number): number => {
  const d = new Date(at)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

/**
 * A chat's state from what a machine knows of it: the first that holds — the agent works, it
 * waits for the person, the turn failed, its background task still goes and the chat will go on by
 * itself (#1215), the answer was not seen yet — else it is done.
 */
export function chatState(chat: {
  running?: boolean
  waiting?: boolean
  failed?: boolean
  background?: boolean
  unread?: boolean
}): ChatState {
  if (chat.waiting) return 'waiting'
  if (chat.running) return 'running'
  if (chat.failed) return 'error'
  if (chat.background) return 'background'
  return chat.unread ? 'unread' : 'done'
}

/**
 * When a chat last changed, as its row says it — the same words on every client: the time today
 * («14:02»), «вчера», else the day («30 нояб.», with the year once it is another one).
 */
export function changedWords(at: number, now: number, locale: 'ru' | 'en'): string {
  const today = startOfDay(now)
  if (at >= today) return dateFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(at)
  if (at >= today - DAY) return locale === 'ru' ? 'вчера' : 'yesterday'
  const sameYear = new Date(at).getFullYear() === new Date(now).getFullYear()
  return dateFormat(locale, {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  }).format(at)
}

/** The chats of «Чаты» as they are grouped: pinned, scheduled, then by day, newest first. */
/** What the grouping reads of a chat: a client's own record only needs these. */
export type Grouped = Pick<SidebarChat, 'changedAt' | 'pinned' | 'pinOrder' | 'scheduled'>

export interface ChatGroups<C extends Grouped = SidebarChat> {
  pinned: C[]
  scheduled: C[]
  days: { day: 'today' | 'yesterday' | 'week' | 'earlier'; chats: C[] }[]
}

export function groupChats<C extends Grouped>(chats: readonly C[], now: number): ChatGroups<C> {
  const newest = [...chats].sort((a, b) => b.changedAt - a.changedAt)
  const today = startOfDay(now)
  const dayOf = (chat: C): ChatGroups['days'][number]['day'] =>
    chat.changedAt >= today
      ? 'today'
      : chat.changedAt >= today - DAY
        ? 'yesterday'
        : chat.changedAt >= today - 7 * DAY
          ? 'week'
          : 'earlier'
  const rest = newest.filter((c) => !c.pinned && !c.scheduled)
  return {
    // #1241: in the order they were pinned; a machine that does not tell it — newest first.
    pinned: newest.filter((c) => c.pinned).sort((a, b) => (a.pinOrder ?? 0) - (b.pinOrder ?? 0)),
    scheduled: newest.filter((c) => c.scheduled && !c.pinned),
    days: (['today', 'yesterday', 'week', 'earlier'] as const)
      .map((day) => ({ day, chats: rest.filter((c) => dayOf(c) === day) }))
      .filter((group) => group.chats.length > 0),
  }
}

/**
 * The runs of one automation, folded into one row of the list (#1100): it stands where its newest
 * run would, carries that run's state, and opens on the runs, newest first.
 */
export interface RunGroup<C> {
  /** The automation's id. */
  id: string
  title: string
  runs: C[]
  changedAt: number
  state?: ChatState
}

type Runnable = Grouped & { run?: RunOf; state?: ChatState }

export const isRunGroup = <C>(entry: C | RunGroup<C>): entry is RunGroup<C> =>
  typeof entry === 'object' && entry !== null && 'runs' in entry

/** The chats with every automation's runs folded into one group; a pinned run stays on its own. */
export function foldRuns<C extends Runnable>(chats: readonly C[]): (C | RunGroup<C>)[] {
  const runs = new Map<string, C[]>()
  const rest: C[] = []
  for (const chat of chats) {
    if (!chat.run || chat.pinned) rest.push(chat)
    else runs.set(chat.run.automation, [...(runs.get(chat.run.automation) ?? []), chat])
  }
  const groups = [...runs].map(([id, list]): RunGroup<C> => {
    const [newest, ...older] = [...list].sort((a, b) => b.changedAt - a.changedAt)
    const head = newest as C
    return {
      id,
      title: head.run?.title ?? '',
      runs: [head, ...older],
      changedAt: head.changedAt,
      ...(head.state ? { state: head.state } : {}),
    }
  })
  return [...rest, ...groups.sort((a, b) => b.changedAt - a.changedAt)]
}

/** A run's row in its group (#1100): the day and the time it started — «сегодня, 09:00». */
export function runWords(at: number, now: number, locale: 'ru' | 'en'): string {
  const time = dateFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(at)
  const day =
    at >= startOfDay(now) ? (locale === 'ru' ? 'сегодня' : 'today') : changedWords(at, now, locale)
  return `${day}, ${time}`
}

/** A run group of a list that has no times: only the runs, in the list's order. */
export type RunsInPlace<C> = Pick<RunGroup<C>, 'id' | 'title' | 'runs'>

/**
 * The runs folded where the list is already in order, newest first (a phone's project page): a
 * group takes the place of its first — newest — run.
 */
export function foldRunsInPlace<C extends { run?: RunOf }>(
  items: readonly C[],
): (C | RunsInPlace<C>)[] {
  const groups = new Map<string, RunsInPlace<C>>()
  const out: (C | RunsInPlace<C>)[] = []
  for (const item of items) {
    const key = item.run?.automation
    if (key === undefined) {
      out.push(item)
      continue
    }
    const group = groups.get(key)
    if (group) group.runs.push(item)
    else {
      const made = { id: key, title: item.run?.title ?? '', runs: [item] }
      groups.set(key, made)
      out.push(made)
    }
  }
  return out
}
