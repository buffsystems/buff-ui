/** @jsxRuntime automatic */
import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react'
import { Gauge } from 'lucide-react'
import { cx } from './cx.ts'
import { ProgressCircle } from './ProgressCircle.tsx'

export type MeterTone = 'ok' | 'warn' | 'crit'

const clamp = (value: number): number =>
  Math.min(100, Math.max(0, Number.isFinite(value) ? Math.round(value) : 0))

/** A thin bar filled to a share: a usage window, the disk. Named for assistive tech by `label`. */
export function Meter({
  value,
  tone,
  label,
  className,
}: {
  /** Percent, 0–100 (clamped). */
  value: number
  tone?: MeterTone
  label?: string
  className?: string
}) {
  const percent = clamp(value)
  const a11y = label
    ? {
        role: 'progressbar',
        'aria-label': label,
        'aria-valuenow': percent,
        'aria-valuemin': 0,
        'aria-valuemax': 100,
      }
    : { 'aria-hidden': true }
  return (
    <span className={cx('ui-meter', tone && `ui-meter--${tone}`, className)} {...a11y}>
      <span className="ui-meter__fill" style={{ width: `${percent}%` }} />
    </span>
  )
}

export interface UsageMeterProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'value'> {
  /** Percent of the tighter window used. */
  value: number
  /** What is measured, in a few words: «5 часов». */
  label: string
  /** The figure as text: «82 %». */
  figure: string
  tone?: MeterTone
  /** The collapsed sidebar: a gauge mark — a coloured ring near the limit — named by `aria-label`. */
  rail?: boolean
  ref?: Ref<HTMLButtonElement>
}

/**
 * The usage indicator of a working surface (#969): a quiet row — what is measured, a thin bar,
 * the figure — that opens the details. In a rail it is a ring.
 */
export function UsageMeter({
  value,
  label,
  figure,
  tone,
  rail = false,
  className,
  ...props
}: UsageMeterProps) {
  if (rail)
    return (
      <button
        type="button"
        className={cx('ui-btn ui-btn--icon ui-btn--ghost ui-btn--md ui-usage-ring', className)}
        aria-label={`${label}: ${figure}`}
        {...props}
      >
        {/* A calm use is a gauge mark: a short arc on a faint ring reads as a spinner. The ring,
            coloured, comes when the use nears the limit. */}
        {tone === 'warn' || tone === 'crit' ? (
          <ProgressCircle value={value} size={20} strokeWidth={2.5} tone={tone} />
        ) : (
          <Gauge aria-hidden className="ui-usage-ring__gauge" />
        )}
      </button>
    )
  return (
    <button type="button" className={cx('ui-usage', className)} {...props}>
      <span className="ui-usage__label">{label}</span>
      <Meter value={value} tone={tone} />
      <span className="ui-usage__figure">{figure}</span>
    </button>
  )
}

export interface UsageWindowView {
  id: string
  /** «Пять часов». */
  title: string
  percent: number
  /** «Использовано 82 %». */
  used: string
  /** «Обновится в 15:39». */
  resets?: string
  tone?: MeterTone
}

/** The usage windows in full: a titled bar each, with the share used and when it starts over. */
export function UsageWindows({
  windows,
  className,
  children,
}: {
  windows: UsageWindowView[]
  className?: string
  /** Under the bars: a note, a link to the settings. */
  children?: ReactNode
}) {
  return (
    <div className={cx('ui-usage-windows', className)}>
      {windows.map((w) => (
        <div key={w.id} className="ui-usage-window">
          <div className="ui-usage-window__head">
            <span className="ui-usage-window__title">{w.title}</span>
            <span className="ui-usage-window__used">{w.used}</span>
          </div>
          <Meter value={w.percent} tone={w.tone} label={w.title} />
          {w.resets && <p className="ui-usage-window__resets">{w.resets}</p>}
        </div>
      ))}
      {children}
    </div>
  )
}
