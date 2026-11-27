// The one-time code field's rule (#969): what a key press or a paste does to the code and
// where the caret goes next. The code is kept as its digits in a row, no gaps. Pure.

export const OTP_LENGTH = 6
/** Seconds before the code can be sent again. */
export const RESEND_WAIT = 30

export interface OtpStep {
  value: string
  /** The cell to focus next. */
  focus: number
  /** Every cell is filled: the moment to submit. */
  complete: boolean
}

/**
 * `typed` entered into cell `index`: one digit replaces that cell (or lands in the first empty
 * one), several — a paste, an autofilled code — go in from there; a whole code replaces all.
 */
export function otpType(value: string, index: number, typed: string, length: number): OtpStep {
  const digits = typed.replace(/\D/g, '')
  if (!digits) return { value, focus: Math.min(index, value.length), complete: false }
  const at = digits.length >= length ? 0 : Math.min(index, value.length)
  const next = (value.slice(0, at) + digits + value.slice(at + digits.length)).slice(0, length)
  const complete = next.length === length
  return { value: next, focus: Math.min(at + digits.length, length - 1), complete }
}

/** Backspace in cell `index`: that digit goes; in an empty cell — the one before it. */
export function otpErase(value: string, index: number): { value: string; focus: number } {
  const at = index < value.length ? index : value.length - 1
  if (at < 0) return { value, focus: 0 }
  return { value: value.slice(0, at) + value.slice(at + 1), focus: at }
}

/** Whole seconds left before «send again», given when the code was sent (ms). */
export function resendWait(sentAt: number, now: number, wait = RESEND_WAIT): number {
  return Math.max(0, Math.ceil(wait - (now - sentAt) / 1000))
}

/** «0:30». */
export function otpClock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}
