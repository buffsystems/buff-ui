// A list drawn again with each change of a chat (#1303): the items that say the same as before are
// handed on as the same objects, so a row can tell by its item alone that it has nothing to redraw.

/** Whether two plain values — text, numbers, lists, objects of those — say the same. */
export function sameValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false
  if (Array.isArray(a) || Array.isArray(b))
    return (
      Array.isArray(a) &&
      Array.isArray(b) &&
      a.length === b.length &&
      a.every((x, n) => sameValue(x, b[n]))
    )
  const [left, right] = [a as Record<string, unknown>, b as Record<string, unknown>]
  const keys = Object.keys(left)
  return (
    keys.length === Object.keys(right).length &&
    keys.every((key) => Object.hasOwn(right, key) && sameValue(left[key], right[key]))
  )
}

/** `now` with every item that did not change taken from `was`; nothing changed — `was` itself. */
export function keptItems<T extends { id: string }>(was: readonly T[], now: readonly T[]): T[] {
  const before = new Map(was.map((item) => [item.id, item]))
  const kept = now.map((item) => {
    const old = before.get(item.id)
    return old && sameValue(old, item) ? old : item
  })
  return kept.length === was.length && kept.every((item, n) => item === was[n])
    ? (was as T[])
    : kept
}
