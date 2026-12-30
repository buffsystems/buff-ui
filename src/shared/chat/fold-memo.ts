// What a chat's fold has already worked out (#1303). A chat at work is folded anew at every piece
// of the answer, and in a long one nearly all of that was the same hundred finished steps put into
// the same words. A client that never changes a message in place — a changed one is a new object —
// keeps this beside the chat and hands it to `foldChat` and `activityOf`: finished work is taken
// from here, only what moves is folded again. A client that edits its messages in place must not.
import type { ActivityItem } from './activity.ts'
import type { Locale } from './dictionary.ts'
import type { PartRec } from './records.ts'
import type { Entry, Turn } from './turns.ts'

interface Folded {
  entries: readonly Entry[]
  startedAt: number
  endedAt: number | undefined
  thoughtMs: number
  locale: Locale
  item: ActivityItem | null
}

export interface FoldMemo {
  /** A part's entries, with the place in the chat they were made for. */
  parts: WeakMap<PartRec, { place: string; entries: Entry[] }>
  /** A finished piece of work in words, by the piece's id. */
  work: Map<string, Folded>
}

export const foldMemo = (): FoldMemo => ({ parts: new WeakMap(), work: new Map() })

export function entriesOnce(
  memo: FoldMemo | undefined,
  part: PartRec,
  place: string,
  make: () => Entry[],
): Entry[] {
  const known = memo?.parts.get(part)
  if (known?.place === place) return known.entries
  const entries = make()
  memo?.parts.set(part, { place, entries })
  return entries
}

/** A piece that is done says the same while its entries and its time are the same. */
export function workOnce(
  memo: FoldMemo | undefined,
  turn: Turn,
  locale: Locale,
  make: () => ActivityItem | null,
): ActivityItem | null {
  if (!memo || turn.status !== 'done' || turn.idled) return make()
  const { entries, startedAt, endedAt, thoughtMs } = turn
  const known = memo.work.get(turn.id)
  if (
    known &&
    known.startedAt === startedAt &&
    known.endedAt === endedAt &&
    known.thoughtMs === thoughtMs &&
    known.locale === locale &&
    known.entries.length === entries.length &&
    known.entries.every((e, n) => e === entries[n])
  )
    return known.item
  const item = make()
  memo.work.set(turn.id, { entries, startedAt, endedAt, thoughtMs, locale, item })
  return item
}
