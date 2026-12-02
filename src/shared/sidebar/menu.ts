// The one sidebar of every client (#1066): what it lists and in what order. Pure — the web, the
// desktop window and the phone ask this and draw the answer with their own components, so the
// three cannot drift apart. What a section holds is each client's own business; this is the map.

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
export type SidebarList = 'projects' | 'chats'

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
/** Pages only a computer's Buff Code has: its phone pairing and its settings. */
const COMPUTER_ONLY: ReadonlySet<SidebarItem> = new Set(['phone', 'settings'])

const cloud = (surface: SidebarSurface): boolean => surface === 'web' || surface === 'phone-web'

/** The menu's items for a surface, in their one order. */
export function sidebarItems(surface: SidebarSurface): SidebarItem[] {
  return ORDER.filter((item) => (cloud(surface) ? !COMPUTER_ONLY.has(item) : !CLOUD_ONLY.has(item)))
}

/** The lists under the menu: the projects only in their view; the chats always. */
export function sidebarLists(view: ChatsView): SidebarList[] {
  return view === 'projects' ? ['projects', 'chats'] : ['chats']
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
export type ChatState = 'running' | 'waiting' | 'unread' | 'done' | 'error'

export interface SidebarChat {
  id: string
  title: string
  /** When it last changed, ms. */
  changedAt: number
  state?: ChatState
  pinned?: boolean
  /** Runs by a schedule: listed under «Запланированные». */
  scheduled?: boolean
  project?: string
}

const DAY = 24 * 60 * 60 * 1000
const startOfDay = (at: number): number => {
  const d = new Date(at)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

/**
 * A chat's state from what a machine knows of it: the first that holds — the agent works, it
 * waits for the person, the turn failed, the answer was not seen yet — else it is done.
 */
export function chatState(chat: {
  running?: boolean
  waiting?: boolean
  failed?: boolean
  unread?: boolean
}): ChatState {
  if (chat.waiting) return 'waiting'
  if (chat.running) return 'running'
  if (chat.failed) return 'error'
  return chat.unread ? 'unread' : 'done'
}

/**
 * When a chat last changed, as its row says it — the same words on every client: the time today
 * («14:02»), «вчера», else the day («30 нояб.», with the year once it is another one).
 */
export function changedWords(at: number, now: number, locale: 'ru' | 'en'): string {
  const today = startOfDay(now)
  if (at >= today)
    return new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(at)
  if (at >= today - DAY) return locale === 'ru' ? 'вчера' : 'yesterday'
  const sameYear = new Date(at).getFullYear() === new Date(now).getFullYear()
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  }).format(at)
}

/** The chats of «Чаты» as they are grouped: pinned, scheduled, then by day, newest first. */
/** What the grouping reads of a chat: a client's own record only needs these. */
export type Grouped = Pick<SidebarChat, 'changedAt' | 'pinned' | 'scheduled'>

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
    pinned: newest.filter((c) => c.pinned),
    scheduled: newest.filter((c) => c.scheduled && !c.pinned),
    days: (['today', 'yesterday', 'week', 'earlier'] as const)
      .map((day) => ({ day, chats: rest.filter((c) => dayOf(c) === day) }))
      .filter((group) => group.chats.length > 0),
  }
}
