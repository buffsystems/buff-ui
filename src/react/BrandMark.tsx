/** @jsxRuntime automatic */
import { cx } from './cx.ts'

/**
 * The Buff mark (#969): the brain glyph on a rounded tile, drawn from tokens so it holds its
 * shape and contrast in both themes. Decorative beside the product's name; give `label` where it
 * stands alone (a rail).
 */
export function BrandMark({
  size = 24,
  label,
  className,
}: {
  /** Edge length, px. */
  size?: number
  label?: string
  className?: string
}) {
  return (
    <svg
      className={cx('ui-brand-mark', className)}
      width={size}
      height={size}
      viewBox="0 0 32 32"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <rect className="ui-brand-mark__tile" width="32" height="32" rx="8" />
      <g className="ui-brand-mark__glyph" transform="translate(6 6) scale(0.8333)">
        <path d="M12 18V5" />
        <path d="M15 13a4.17 4.17 0 0 1-3-4 4.17 4.17 0 0 1-3 4" />
        <path d="M17.598 6.5A3 3 0 1 0 12 5a3 3 0 1 0-5.598 1.5" />
        <path d="M17.997 5.125a4 4 0 0 1 2.526 5.77" />
        <path d="M18 18a4 4 0 0 0 2-7.464" />
        <path d="M19.967 17.483A4 4 0 1 1 12 18a4 4 0 1 1-7.967-.517" />
        <path d="M6 18a4 4 0 0 1-2-7.464" />
        <path d="M6.003 5.125a4 4 0 0 0-2.526 5.77" />
      </g>
    </svg>
  )
}
