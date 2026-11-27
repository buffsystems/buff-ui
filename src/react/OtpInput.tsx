/** @jsxRuntime automatic */
import { useEffect, useRef, type ClipboardEvent, type KeyboardEvent } from 'react'
import { OTP_LENGTH, otpErase, otpType } from '../shared/otp.ts'
import { cx } from './cx.ts'
import { useFieldControl } from './Field.tsx'
import { useWords } from './words.ts'

export interface OtpInputProps {
  /** The digits entered so far, in a row. */
  value: string
  onChange: (value: string) => void
  /** The last cell was filled: submit. */
  onComplete?: (value: string) => void
  length?: number
  /** Names the group: «Код из письма». */
  label: string
  /** Names a cell; the default is «Цифра 2 из 6». */
  cellLabel?: (index: number, length: number) => string
  autoFocus?: boolean
  disabled?: boolean
  invalid?: boolean
  'aria-describedby'?: string
  className?: string
}

/**
 * A one-time code as six cells (#969). Typing moves on by itself, Backspace steps back, a
 * pasted or autofilled code fills every cell at once, and the last digit calls `onComplete`.
 * Controlled; inside a `Field` (as a `group`) it takes the field's hint and error.
 */
export function OtpInput({
  value,
  onChange,
  onComplete,
  length = OTP_LENGTH,
  label,
  cellLabel,
  autoFocus = false,
  disabled = false,
  invalid,
  className,
  ...props
}: OtpInputProps) {
  const words = useWords()
  const aria = useFieldControl({
    'aria-describedby': props['aria-describedby'],
    'aria-invalid': invalid,
  })
  const cells = useRef<(HTMLInputElement | null)[]>([])
  const name =
    cellLabel ??
    ((i: number, n: number) =>
      words.codeDigit.replace('{n}', String(i + 1)).replace('{of}', String(n)))

  useEffect(() => {
    if (autoFocus) cells.current[Math.min(value.length, length - 1)]?.focus()
    // Focus once, when the field appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoFocus])

  const focus = (index: number) => {
    const cell = cells.current[index]
    cell?.focus()
    cell?.select()
  }
  const enter = (index: number, typed: string) => {
    const step = otpType(value, index, typed, length)
    if (step.value !== value) onChange(step.value)
    focus(step.focus)
    if (step.complete && step.value !== value) onComplete?.(step.value)
  }
  const key = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (/^\d$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // The same digit over a filled cell changes nothing for the browser: take the key itself.
      e.preventDefault()
      enter(index, e.key)
    } else if (e.key === 'Backspace') {
      e.preventDefault()
      const step = otpErase(value, index)
      if (step.value !== value) onChange(step.value)
      focus(step.focus)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      focus(Math.max(0, index - 1))
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      focus(Math.min(length - 1, Math.min(value.length, index + 1)))
    }
  }
  const paste = (index: number, e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault()
    enter(index, e.clipboardData.getData('text'))
  }

  return (
    <div
      role="group"
      aria-label={label}
      aria-describedby={aria['aria-describedby']}
      className={cx('ui-otp', className)}
      data-invalid={aria['aria-invalid'] ? '' : undefined}
    >
      {Array.from({ length }, (_, i) => (
        <input
          key={i}
          ref={(el) => {
            cells.current[i] = el
          }}
          className="ui-otp__cell"
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          aria-label={name(i, length)}
          aria-invalid={aria['aria-invalid']}
          disabled={disabled}
          value={value[i] ?? ''}
          onChange={(e) => enter(i, e.target.value.replace(value[i] ?? '', '') || e.target.value)}
          onKeyDown={(e) => key(i, e)}
          onPaste={(e) => paste(i, e)}
          onFocus={(e) => e.target.select()}
        />
      ))}
    </div>
  )
}
