// The one-time code field's rule (#969): digits only, typed or pasted, filled left to right;
// the sixth digit completes it; «send again» waits half a minute.
import { describe, expect, it } from 'vitest'
import { otpClock, otpErase, otpType, resendWait } from '../src/shared/otp.ts'

describe('otpType', () => {
  it('a digit fills its cell and moves on', () => {
    expect(otpType('', 0, '4', 6)).toEqual({ value: '4', focus: 1, complete: false })
    expect(otpType('41', 2, '7', 6)).toEqual({ value: '417', focus: 3, complete: false })
  })

  it('a digit typed past the filled part lands in the first empty cell', () => {
    expect(otpType('4', 4, '9', 6)).toEqual({ value: '49', focus: 2, complete: false })
  })

  it('a digit typed over a filled cell replaces it', () => {
    expect(otpType('417', 1, '0', 6)).toEqual({ value: '407', focus: 2, complete: false })
  })

  it('anything but digits is dropped', () => {
    expect(otpType('4', 1, 'a', 6)).toEqual({ value: '4', focus: 1, complete: false })
  })

  it('a pasted code fills every cell and completes, spaces and dashes aside', () => {
    expect(otpType('', 0, '417 902', 6)).toEqual({ value: '417902', focus: 5, complete: true })
    expect(otpType('12', 2, 'код: 417-902', 6)).toEqual({
      value: '417902',
      focus: 5,
      complete: true,
    })
  })

  it('a pasted part goes in from the cell it was pasted into', () => {
    expect(otpType('41', 2, '79', 6)).toEqual({ value: '4179', focus: 4, complete: false })
  })

  it('the last digit completes the code', () => {
    expect(otpType('41790', 5, '2', 6)).toEqual({ value: '417902', focus: 5, complete: true })
  })

  it('what is longer than the code is cut', () => {
    expect(otpType('', 0, '41790288', 6).value).toBe('417902')
  })
})

describe('otpErase', () => {
  it('clears the cell it is in', () => {
    expect(otpErase('417', 2)).toEqual({ value: '41', focus: 2 })
  })

  it('in an empty cell clears the one before and steps back', () => {
    expect(otpErase('41', 2)).toEqual({ value: '4', focus: 1 })
  })

  it('in the middle removes that digit and keeps the rest together', () => {
    expect(otpErase('4179', 1)).toEqual({ value: '479', focus: 1 })
  })

  it('at the start of an empty field does nothing', () => {
    expect(otpErase('', 0)).toEqual({ value: '', focus: 0 })
  })
})

describe('resend', () => {
  it('waits thirty seconds after a send', () => {
    expect(resendWait(1000, 1000)).toBe(30)
    expect(resendWait(1000, 12500)).toBe(19)
    expect(resendWait(1000, 31000)).toBe(0)
    expect(resendWait(1000, 99000)).toBe(0)
  })

  it('reads as a clock', () => {
    expect(otpClock(30)).toBe('0:30')
    expect(otpClock(9)).toBe('0:09')
    expect(otpClock(75)).toBe('1:15')
  })
})
