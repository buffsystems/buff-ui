/** @jsxRuntime automatic */
import { Lightbulb } from 'lucide-react'
import { RadioGroup, RadioItem } from './RadioGroup.tsx'
import { ResponsiveOverlay } from './ResponsiveOverlay.tsx'
import type { ThinkingOption } from './TierPicker.tsx'

/**
 * The thinking chip of the composer (#969), beside the model chip: «💡 Обычные» opens the levels
 * the chosen tier offers, one line each. Its own control, as the leaders keep reasoning effort
 * apart from the model. A popover beside the chip; a sheet from the bottom edge on a phone. On a
 * narrow box the chip keeps only its icon; its name stays for screen readers.
 */
export function ThinkingPicker({
  label,
  levels,
  value,
  onChange,
  open,
  onOpenChange,
  disabled = false,
}: {
  /** Names the chip and the panel: «Размышления». */
  label: string
  levels: ThinkingOption[]
  value?: string
  onChange: (id: string) => void
  open: boolean
  onOpenChange: (open: boolean) => void
  disabled?: boolean
}) {
  const current = levels.find((l) => l.id === value)
  return (
    <ResponsiveOverlay
      open={open}
      onOpenChange={onOpenChange}
      title={label}
      side="top"
      align="end"
      className="ui-tier-panel"
      trigger={
        <button
          type="button"
          className="ui-chip ui-thinking-chip"
          disabled={disabled}
          aria-label={current ? `${label}: ${current.name}` : label}
          title={label}
        >
          <Lightbulb aria-hidden />
          <span className="ui-thinking-chip__name">{current?.name ?? label}</span>
        </button>
      }
    >
      <div className="ui-tier">
        <RadioGroup value={value ?? ''} aria-label={label} onValueChange={onChange}>
          {levels.map((l) => (
            <RadioItem key={l.id} value={l.id} label={l.name} hint={l.hint} />
          ))}
        </RadioGroup>
      </div>
    </ResponsiveOverlay>
  )
}
