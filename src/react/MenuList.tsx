/** @jsxRuntime automatic */
import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cx } from './cx.ts'

/**
 * A menu as plain rows (#969): what a bottom sheet or a popover holds where a Radix menu does
 * not fit — a phone's sheet of a row's actions. Rows are buttons as tall as the pointer needs.
 */
export function MenuList({
  label,
  className,
  children,
}: {
  label?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div role="group" aria-label={label} className={cx('ui-menu-list', className)}>
      {children}
    </div>
  )
}

export function MenuListItem({
  icon: Icon,
  label,
  hint,
  trailing,
  destructive = false,
  disabled = false,
  onSelect,
}: {
  icon?: LucideIcon
  label: ReactNode
  hint?: ReactNode
  trailing?: ReactNode
  /** The action destroys something. */
  destructive?: boolean
  disabled?: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      className={cx('ui-menu-row', destructive && 'ui-menu-row--destructive')}
      disabled={disabled}
      onClick={onSelect}
    >
      {Icon && <Icon aria-hidden className="ui-menu-row__icon" />}
      <span className="ui-menu-row__text">
        <span>{label}</span>
        {hint && <span className="ui-menu-row__hint">{hint}</span>}
      </span>
      {trailing && <span className="ui-menu-row__trailing">{trailing}</span>}
    </button>
  )
}

export function MenuListSeparator() {
  return <hr className="ui-menu-list__rule" />
}
