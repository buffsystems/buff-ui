// Moving a Claude Code and Codex setup into Buff Code (#1138): what the offer shows and what the
// result tells. Pure data — the engine finds the items; the window and the console draw them.

export type HarnessSource = 'claude' | 'codex'

export const HARNESS_SOURCE_NAMES: Record<HarnessSource, string> = {
  claude: 'Claude Code',
  codex: 'Codex',
}

/** The offer on the machine's first start, or on a project's first opening. */
export type HarnessScope = 'machine' | 'project'

/**
 * A group of the offer. `works` is what Buff Code already reads in place (instruction files,
 * rules, skills): shown, never copied. `personalMcp` is a project's servers kept in the user's own
 * Claude Code file, which go to personal settings outside the repository. `memory` is Codex's on
 * the machine and the project's own in a project; `claudeMemory` is Claude Code's auto memory of
 * the found projects and its user-scope agent memory, offered on the machine.
 */
export type HarnessGroupKind =
  | 'mcp'
  | 'commands'
  | 'claudeFiles'
  | 'claudeInstructions'
  | 'instructions'
  | 'memory'
  | 'claudeMemory'
  | 'projects'
  | 'chats'
  | 'personalMcp'
  | 'works'

export interface HarnessItem {
  name: string
  source: HarnessSource
  /** A path or a count beside the name: «~/.claude/agents», «чатов: 96». */
  detail?: string
  /**
   * `exists`: Buff Code has one by this name — skipped, never overwritten. `excluded`: left out on
   * purpose (Claude Code's settings, a link out of the project).
   */
  state?: 'exists' | 'unreadable' | 'excluded'
  /** Why an unreadable file was not read, or why it is left out. */
  reason?: string
  /** What will not come over whole: a transport, a field Buff Code has no place for. */
  notes?: readonly string[]
  /** How many it stands for when its parts are not listed (a project's chats). */
  count?: number
  /** Its parts, each picked on its own: a project's chats. */
  children?: readonly HarnessItem[]
}

export interface HarnessGroup {
  kind: HarnessGroupKind
  items: readonly HarnessItem[]
}

export interface HarnessOfferView {
  scope: HarnessScope
  /** The project's name, for the project offer. */
  project?: string
  groups: readonly HarnessGroup[]
}

export interface HarnessSkip {
  name: string
  reason: string
}

export interface HarnessResultGroup {
  kind: HarnessGroupKind
  moved: number
  /** Already in Buff Code under the same name. */
  already: number
  skipped: readonly HarnessSkip[]
  /** Brought over, but not whole: what was left behind. */
  notes?: readonly HarnessSkip[]
}

/** What can be picked one by one: an item without parts, or one part of an item. */
export interface HarnessLeaf {
  key: string
  /** How many it stands for: 1, or a project's chats when they are not listed. */
  weight: number
  /** Not «already here», not unreadable, not in «already works». */
  selectable: boolean
}

export type HarnessTick = 'all' | 'some' | 'none'

/** An item's key under its parent's: the group's kind, or the item that holds it. */
export const harnessItemKey = (parent: string, item: HarnessItem): string =>
  `${parent}/${item.source}:${item.name}`

/** Every leaf under a node — a group (`parent` is its kind) or an item with parts. */
export function harnessLeaves(
  parent: string,
  items: readonly HarnessItem[],
  locked = false,
): HarnessLeaf[] {
  return items.flatMap((item) => {
    const key = harnessItemKey(parent, item)
    if (item.children) return harnessLeaves(key, item.children, locked || !!item.state)
    return [{ key, weight: item.count ?? 1, selectable: !locked && !item.state }]
  })
}

export const harnessGroupLeaves = (group: HarnessGroup): HarnessLeaf[] =>
  harnessLeaves(group.kind, group.items, group.kind === 'works')

/** All, some or none of the leaves that can be picked are picked. */
export function harnessTick(leaves: HarnessLeaf[], picked: ReadonlySet<string>): HarnessTick {
  const open = leaves.filter((leaf) => leaf.selectable)
  const on = open.filter((leaf) => picked.has(leaf.key)).length
  if (on === 0) return 'none'
  return on === open.length ? 'all' : 'some'
}

/** How many a node holds, and how many of them are picked. */
export function harnessAmount(
  leaves: HarnessLeaf[],
  picked: ReadonlySet<string>,
): { picked: number; total: number } {
  const sum = (list: HarnessLeaf[]) => list.reduce((n, leaf) => n + leaf.weight, 0)
  return { picked: sum(leaves.filter((leaf) => picked.has(leaf.key))), total: sum(leaves) }
}

/** Tick or clear every leaf that can be picked. */
export function harnessToggle(
  leaves: HarnessLeaf[],
  picked: ReadonlySet<string>,
  on: boolean,
): Set<string> {
  const next = new Set(picked)
  for (const leaf of leaves) {
    if (!leaf.selectable) continue
    if (on) next.add(leaf.key)
    else next.delete(leaf.key)
  }
  return next
}

/** Picked when the offer opens: everything that can be. */
export const harnessDefaultPick = (groups: readonly HarnessGroup[]): Set<string> =>
  new Set(
    groups
      .flatMap(harnessGroupLeaves)
      .filter((leaf) => leaf.selectable)
      .map((leaf) => leaf.key),
  )
