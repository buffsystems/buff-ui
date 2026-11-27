/** @jsxRuntime automatic */
import {
  useRef,
  type ComponentProps,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import * as RadioPrimitive from '@radix-ui/react-radio-group'
import { cx } from './cx.ts'

const ARROWS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])

/**
 * One choice out of a few, all visible at once. Arrow keys move and pick. Name the set with
 * aria-label, aria-labelledby or a <Field group>.
 *
 * Radix picks on the focus an arrow brings only while it has seen the key on `document` — but
 * React hands the key to the group at its root first, so a single press moved the focus and
 * picked nothing (#969, R2-24). The group picks the radio the arrow landed on itself.
 */
export function RadioGroup({
  orientation = 'vertical',
  className,
  onKeyDown,
  onFocusCapture,
  ...props
}: ComponentProps<typeof RadioPrimitive.Root>) {
  // The arrow moves the focus a task later (Radix): the focus that follows is the arrow's.
  const arrowed = useRef(false)
  const keyed = (e: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e)
    if (!ARROWS.has(e.key)) return
    arrowed.current = true
    setTimeout(() => (arrowed.current = false))
  }
  const landed = (e: FocusEvent<HTMLDivElement>) => {
    onFocusCapture?.(e)
    const radio = e.target
    if (
      arrowed.current &&
      radio instanceof HTMLElement &&
      radio.getAttribute('role') === 'radio' &&
      radio.getAttribute('aria-checked') !== 'true'
    )
      radio.click()
  }
  return (
    <RadioPrimitive.Root
      onKeyDown={keyed}
      onFocusCapture={landed}
      orientation={orientation}
      className={cx(
        'ui-radio-group',
        orientation === 'horizontal' && 'ui-radio-group--horizontal',
        className,
      )}
      {...props}
    />
  )
}

/** A radio with its label (and an optional hint under it) as one clickable row. */
export function RadioItem({
  label,
  hint,
  className,
  ...props
}: Omit<ComponentProps<typeof RadioPrimitive.Item>, 'children'> & {
  label: ReactNode
  hint?: ReactNode
}) {
  return (
    <label className={cx('ui-radio', props.disabled && 'ui-radio--disabled', className)}>
      <RadioPrimitive.Item className="ui-radio__control" {...props}>
        <RadioPrimitive.Indicator className="ui-radio__dot" />
      </RadioPrimitive.Item>
      <span className="ui-radio__text">
        <span>{label}</span>
        {hint && <span className="ui-field__hint">{hint}</span>}
      </span>
    </label>
  )
}
