/** @jsxRuntime automatic */
import { useId } from 'react'
import { ChevronDown } from 'lucide-react'
import { RadioGroup, RadioItem } from './RadioGroup.tsx'
import { ResponsiveOverlay } from './ResponsiveOverlay.tsx'

export interface TierOption {
  id: string
  /** «Продвинутая» — the tier's word as the operator set it (#1052), never a model's name. */
  name: string
  /** One line: what it is for. */
  hint: string
}

export interface ThinkingOption {
  id: string
  /** «Обычные» */
  name: string
  hint?: string
}

/**
 * The model chip of the composer (#969): «Продвинутая · обычные размышления ▾» opens the four
 * tiers, one line each, and under them the thinking levels the chosen tier offers. A popover
 * beside the chip; a sheet from the bottom edge on a phone. The choice applies at once and the
 * panel stays open, so the level can be picked after the tier.
 */
export function TierPicker({
  label,
  tiers,
  value,
  onChange,
  thinkingLabel,
  levels = [],
  level,
  onLevelChange,
  chipLevel,
  chipLevelShort,
  open,
  onOpenChange,
  disabled = false,
}: {
  /** Names the chip and the panel: «Модель». */
  label: string
  tiers: TierOption[]
  value: string
  onChange: (id: string) => void
  /** Heads the levels: «Размышления». */
  thinkingLabel: string
  levels?: ThinkingOption[]
  level?: string
  onLevelChange?: (id: string) => void
  /** The level as the chip says it after the tier: «обычные размышления». */
  chipLevel?: string
  /** The same in a word, for a chip with no room: «обычные». */
  chipLevelShort?: string
  open: boolean
  onOpenChange: (open: boolean) => void
  disabled?: boolean
}) {
  const tier = tiers.find((t) => t.id === value)
  const thinking = useId()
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
          className="ui-chip ui-tier-chip"
          disabled={disabled}
          aria-label={`${label}: ${[tier?.name, chipLevel].filter(Boolean).join(', ')}`}
        >
          <span className="ui-tier-chip__name">{tier?.name ?? label}</span>
          {chipLevel && (
            <span className="ui-tier-chip__level" data-short={chipLevelShort ? '' : undefined}>
              · {chipLevel}
            </span>
          )}
          {chipLevelShort && (
            <span className="ui-tier-chip__level ui-tier-chip__level--short" aria-hidden>
              · {chipLevelShort}
            </span>
          )}
          <ChevronDown aria-hidden />
        </button>
      }
    >
      <div className="ui-tier">
        <RadioGroup value={value} aria-label={label} onValueChange={onChange}>
          {tiers.map((t) => (
            <RadioItem key={t.id} value={t.id} label={t.name} hint={t.hint} />
          ))}
        </RadioGroup>
        {levels.length > 0 && (
          <>
            <p className="ui-tier__label" id={thinking}>
              {thinkingLabel}
            </p>
            <RadioGroup
              value={level ?? ''}
              aria-labelledby={thinking}
              onValueChange={(id) => onLevelChange?.(id)}
            >
              {levels.map((l) => (
                <RadioItem key={l.id} value={l.id} label={l.name} hint={l.hint} />
              ))}
            </RadioGroup>
          </>
        )}
      </div>
    </ResponsiveOverlay>
  )
}
