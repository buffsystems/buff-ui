// Which rows of a chat are built (#1303). A chat opens at its end, and a hundred messages are
// thousands of views: building them all took seconds of the processor at every opening, most of
// them for rows nobody scrolls to. So the end is built, and the rows above as the reader comes
// near them — the way an earlier page loads. A row once built stays: what is selected, opened or
// scrolled to in it is never lost.
import { useEffect, useReducer, useRef } from 'react'

/** Rows built when a chat opens: several screens of it. */
export const TAIL_ROWS = 30
/** Rows built at once as the reader comes near the first built one. */
export const MORE_ROWS = 40
/** How long after the new rows are laid out the reader's place is known again. */
const SETTLED_MS = 150

/** The first row to build; `built` — the ids built before, `keep` — a row that must be there. */
export function tailStart(
  items: readonly { id: string }[],
  built: ReadonlySet<string>,
  keep = -1,
): number {
  const before = items.findIndex((item) => built.has(item.id))
  const starts = [items.length - TAIL_ROWS]
  if (before >= 0) starts.push(before)
  if (keep >= 0) starts.push(keep - TAIL_ROWS / 2)
  return Math.max(0, Math.min(...starts))
}

export function useChatTail<T extends { id: string }>(
  items: readonly T[],
  { all, keep }: { all: boolean; keep: number },
): {
  rows: readonly T[]
  /** How many rows stand above the built ones. */
  hidden: number
  /** Builds the rows above; absent — there are none, or they are being laid out. */
  more?: () => void
  onLaidOut: () => void
} {
  const built = useRef(new Set<string>()).current
  const growing = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const [, again] = useReducer((n: number) => n + 1, 0)
  useEffect(() => () => clearTimeout(timer.current), [])
  const hidden = all ? 0 : tailStart(items, built, keep)
  const rows = hidden === 0 ? items : items.slice(hidden)
  for (const row of rows) built.add(row.id)
  const more = () => {
    if (growing.current) return
    growing.current = true
    for (const row of items.slice(Math.max(0, hidden - MORE_ROWS), hidden)) built.add(row.id)
    again()
  }
  return {
    rows,
    hidden,
    ...(hidden > 0 && !growing.current ? { more } : {}),
    onLaidOut: () => {
      if (!growing.current) return
      clearTimeout(timer.current)
      timer.current = setTimeout(() => {
        growing.current = false
        again()
      }, SETTLED_MS)
    },
  }
}
