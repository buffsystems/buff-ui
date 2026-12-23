/*
  «Помочь улучшить модель» (#1237): the person hands past chats over to train our own model. What
  the offer, the list of chats and the settings of the window, the web and the phone draw, as plain
  data. Presentational: nothing here knows how a chat was read or sent.
*/

export interface ImproveChat {
  id: string
  title: string
  /** The project's name; none — a chat outside projects. */
  project?: string
  /** The last message's day, in words. */
  when: string
  /** Handed over before and continued since: its new version is offered. */
  changed?: boolean
}

export interface ImproveGroup {
  project: string | null
  chats: ImproveChat[]
}

/** The chats by project in the order they come; those outside projects go last. */
export function improveGroups(chats: readonly ImproveChat[]): ImproveGroup[] {
  const groups = new Map<string | null, ImproveChat[]>()
  for (const chat of chats) {
    const key = chat.project ?? null
    groups.set(key, [...(groups.get(key) ?? []), chat])
  }
  const outside = groups.get(null)
  groups.delete(null)
  const all: ImproveGroup[] = [...groups].map(([project, list]) => ({ project, chats: list }))
  return outside ? [...all, { project: null, chats: outside }] : all
}

export type ImproveTick = 'all' | 'some' | 'none'

export function improveTick(
  chats: readonly ImproveChat[],
  picked: ReadonlySet<string>,
): ImproveTick {
  const count = chats.filter((chat) => picked.has(chat.id)).length
  return count === 0 ? 'none' : count === chats.length ? 'all' : 'some'
}

/** A press on a tick: everything under it is picked, or — when all was — cleared. */
export function improveToggle(
  chats: readonly ImproveChat[],
  picked: ReadonlySet<string>,
): Set<string> {
  const next = new Set(picked)
  const clear = improveTick(chats, picked) === 'all'
  for (const chat of chats) {
    if (clear) next.delete(chat.id)
    else next.add(chat.id)
  }
  return next
}

/** A chat handed over, or on its way. */
export interface ImproveSentChat {
  id: string
  title: string
  state: 'sent' | 'sending' | 'waiting'
  /** `sent`: the day it was accepted; `waiting`: when the next try is. In words. */
  when?: string
}
