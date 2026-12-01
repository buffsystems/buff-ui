import { useState, type KeyboardEvent } from 'react'

/**
 * The active row of a list driven from its search field (a combobox): ↑/↓ move through the
 * rows and wrap, Enter picks, the pointer may move the same mark. The first row is active
 * until another is chosen, and again once the chosen one is gone.
 */
export function useActiveOption<T extends { value: string }>(
  rows: readonly T[],
  options: {
    /** The DOM id of a row: the active one is scrolled into view. */
    idOf: (row: T) => string
    onPick: (row: T) => void
    /** Active when the list opens (a picker's current choice). */
    initial?: string
  },
): {
  active: T | undefined
  setActive: (value: string | undefined) => void
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void
} {
  const [value, setActive] = useState(options.initial)
  const active = rows.find((row) => row.value === value) ?? rows[0]
  const move = (delta: 1 | -1) => {
    if (!rows.length) return
    const index = active ? rows.indexOf(active) : -1
    const next = rows[(index + delta + rows.length) % rows.length]!
    setActive(next.value)
    document.getElementById(options.idOf(next))?.scrollIntoView({ block: 'nearest' })
  }
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      move(event.key === 'ArrowDown' ? 1 : -1)
    } else if (event.key === 'Enter' && active) {
      event.preventDefault()
      options.onPick(active)
    }
  }
  return { active, setActive, onKeyDown }
}
