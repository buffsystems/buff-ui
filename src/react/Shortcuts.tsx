/** @jsxRuntime automatic */
import type { ReactNode } from 'react'
import { cx } from './cx.ts'
import { Kbd } from './Kbd.tsx'

export interface ShortcutView {
  id: string
  /** What the keys do: «Поиск». */
  label: ReactNode
  /** The keys, pressed together: `['Ctrl', 'K']`. */
  keys: string[]
}

/** A list of keyboard shortcuts (#969): what each does at the start, its keys at the end. */
export function ShortcutList({
  items,
  label,
  className,
}: {
  items: ShortcutView[]
  /** Names the list for assistive tech. */
  label?: string
  className?: string
}) {
  return (
    <dl aria-label={label} className={cx('ui-shortcuts', className)}>
      {items.map((item) => (
        <div key={item.id} className="ui-shortcuts__row">
          <dt className="ui-shortcuts__label">{item.label}</dt>
          <dd className="ui-shortcuts__keys">
            {item.keys.map((key) => (
              <Kbd key={key}>{key}</Kbd>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  )
}
