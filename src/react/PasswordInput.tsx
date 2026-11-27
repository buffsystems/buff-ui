/** @jsxRuntime automatic */
import { useState, type InputHTMLAttributes, type Ref } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { cx } from './cx.ts'
import { useFieldControl, useFieldLabelId } from './Field.tsx'
import { useWords } from './words.ts'

/**
 * A password field with a show / hide toggle at its end (#969). The toggle is a button of its
 * own (it keeps its place in the tab order after the field) and never submits the form.
 */
export function PasswordInput({
  className,
  showLabel,
  hideLabel,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  showLabel?: string
  hideLabel?: string
  ref?: Ref<HTMLInputElement>
}) {
  const words = useWords()
  const [shown, setShown] = useState(false)
  const aria = useFieldControl(props)
  // Inside a Field the toggle sits in the same <label>: name the field by the label's text alone.
  const labelId = useFieldLabelId()
  return (
    <div className={cx('ui-password', className)}>
      <input
        className="ui-input ui-password__input"
        aria-labelledby={props['aria-label'] ? undefined : labelId}
        {...props}
        {...aria}
        type={shown ? 'text' : 'password'}
      />
      <button
        type="button"
        className="ui-password__toggle"
        aria-label={shown ? (hideLabel ?? words.hidePassword) : (showLabel ?? words.showPassword)}
        aria-pressed={shown}
        disabled={props.disabled}
        onClick={() => setShown((v) => !v)}
      >
        {shown ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
      </button>
    </div>
  )
}
