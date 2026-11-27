/** @jsxRuntime automatic */
import type { KeyboardEvent, ReactNode } from 'react'
import { Plus, type LucideIcon } from 'lucide-react'
import { cx } from './cx.ts'
import { IconButton } from './IconButton.tsx'
import { ResponsiveOverlay } from './ResponsiveOverlay.tsx'
import { Switch } from './Switch.tsx'

/** The arrows, Home and End move through a menu's rows — the way any menu answers the keys. */
function rove(e: KeyboardEvent<HTMLDivElement>): void {
  const step = { ArrowDown: 1, ArrowUp: -1, Home: 0, End: 0 }[e.key]
  if (step === undefined) return
  const rows = [
    ...e.currentTarget.querySelectorAll<HTMLElement>(
      'button:not(:disabled), a[href], [role="switch"]:not(:disabled)',
    ),
  ]
  if (rows.length === 0) return
  e.preventDefault()
  const at = rows.indexOf(document.activeElement as HTMLElement)
  const next =
    e.key === 'Home'
      ? 0
      : e.key === 'End'
        ? rows.length - 1
        : (Math.max(at, step > 0 ? -1 : 0) + step + rows.length) % rows.length
  rows[next]!.focus()
}

/**
 * The composer's «+» (#969): one button for everything that is added to a message — a file,
 * something from storage, a mode, the connections. A popover over the button where there is a
 * mouse or room, a sheet from the bottom edge on a phone. The arrow keys move through its rows.
 */
export function ComposerMenu({
  label,
  open,
  onOpenChange,
  disabled = false,
  onClosed,
  children,
}: {
  /** Names the button and the menu: «Добавить». */
  label: string
  open: boolean
  onOpenChange: (open: boolean) => void
  disabled?: boolean
  /** After it has closed and given the focus back to «+»: run a picked item's action here. */
  onClosed?: () => void
  children: ReactNode
}) {
  return (
    <ResponsiveOverlay
      open={open}
      onOpenChange={onOpenChange}
      title={label}
      side="top"
      align="start"
      className="ui-composer-menu"
      tooltip={label}
      {...(onClosed ? { onClosed } : {})}
      trigger={<IconButton icon={Plus} aria-label={label} size="sm" disabled={disabled} />}
    >
      <div className="ui-menu-list" onKeyDown={rove}>
        {children}
      </div>
    </ResponsiveOverlay>
  )
}

/** A heading over a group of rows: «Подключения». */
export function ComposerMenuLabel({ children }: { children: ReactNode }) {
  return <p className="ui-menu-list__label">{children}</p>
}

/** One action of the menu: an icon, a name, and a second line where it helps. */
export function ComposerMenuItem({
  icon: Icon,
  label,
  hint,
  trailing,
  disabled = false,
  onSelect,
}: {
  icon: LucideIcon
  label: ReactNode
  hint?: ReactNode
  /** At the row's end: a status word, a count. */
  trailing?: ReactNode
  disabled?: boolean
  onSelect: () => void
}) {
  return (
    <button type="button" className="ui-menu-row" disabled={disabled} onClick={onSelect}>
      <Icon aria-hidden className="ui-menu-row__icon" />
      <span className="ui-menu-row__text">
        <span>{label}</span>
        {hint && <span className="ui-menu-row__hint">{hint}</span>}
      </span>
      {trailing && <span className="ui-menu-row__trailing">{trailing}</span>}
    </button>
  )
}

/** A fact of the menu that is not pressed: a connected service with its state. */
export function ComposerMenuInfo({
  icon: Icon,
  label,
  trailing,
}: {
  icon: LucideIcon
  label: ReactNode
  trailing?: ReactNode
}) {
  return (
    <div className="ui-menu-row ui-menu-row--static">
      <Icon aria-hidden className="ui-menu-row__icon" />
      <span className="ui-menu-row__text">{label}</span>
      {trailing && <span className="ui-menu-row__trailing">{trailing}</span>}
    </div>
  )
}

/** A mode switched on and off in the menu: the whole row is the switch's label. */
export function ComposerMenuSwitch({
  icon: Icon,
  label,
  hint,
  checked,
  onCheckedChange,
  disabled = false,
}: {
  icon: LucideIcon
  label: ReactNode
  hint?: ReactNode
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  disabled?: boolean
}) {
  return (
    <label className={cx('ui-menu-row', disabled && 'ui-menu-row--disabled')}>
      <Icon aria-hidden className="ui-menu-row__icon" />
      <span className="ui-menu-row__text">
        <span>{label}</span>
        {hint && <span className="ui-menu-row__hint">{hint}</span>}
      </span>
      <Switch checked={checked} onCheckedChange={onCheckedChange} disabled={disabled} />
    </label>
  )
}

export function ComposerMenuSeparator() {
  return <hr className="ui-menu-list__rule" />
}
