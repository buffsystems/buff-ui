// @vitest-environment jsdom
// A live chat on the phone follows what arrives while the reader is at the bottom (#703).
import { act, renderHook } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { useFollowEnd } from '../src/native/follow-end.ts'

/** A scroller not yet drawn in full: its content is shorter than its viewport. */
const short = (y: number) =>
  ({
    nativeEvent: {
      contentOffset: { x: 0, y },
      contentSize: { width: 300, height: 200 },
      layoutMeasurement: { width: 300, height: 400 },
    },
  }) as never

const scrolled = (y: number, height = 1000) =>
  ({
    nativeEvent: {
      contentOffset: { x: 0, y },
      contentSize: { width: 300, height },
      layoutMeasurement: { width: 300, height: 400 },
    },
  }) as never

function mount(start?: 'end' | 'top') {
  const hook = renderHook(() => useFollowEnd(start))
  const scrollToEnd = vi.fn()
  const scrollTo = vi.fn()
  hook.result.current.ref.current = { scrollToEnd, scrollTo } as never
  return { hook, scrollToEnd, scrollTo }
}

test('new content scrolls down while the reader is at the bottom', () => {
  const { hook, scrollToEnd } = mount()
  act(() => hook.result.current.onContentSizeChange())
  act(() => hook.result.current.onContentSizeChange())
  expect(scrollToEnd).toHaveBeenCalledTimes(2)
})

test('a reader who scrolled up stays put until back at the bottom', () => {
  const { hook, scrollToEnd } = mount()
  act(() => hook.result.current.onScroll(scrolled(600)))
  act(() => hook.result.current.onScroll(scrolled(100)))
  expect(hook.result.current.atEnd).toBe(false)
  act(() => hook.result.current.onContentSizeChange())
  expect(scrollToEnd).not.toHaveBeenCalled()
  act(() => hook.result.current.onScroll(scrolled(600)))
  act(() => hook.result.current.onContentSizeChange())
  expect(scrollToEnd).toHaveBeenCalledTimes(1)
})

test('«to the latest» resumes following', () => {
  const { hook, scrollToEnd } = mount()
  act(() => hook.result.current.onScroll(scrolled(600)))
  act(() => hook.result.current.onScroll(scrolled(0)))
  expect(hook.result.current.atEnd).toBe(false)
  act(() => hook.result.current.toEnd())
  expect(hook.result.current.atEnd).toBe(true)
  act(() => hook.result.current.onContentSizeChange())
  expect(scrollToEnd).toHaveBeenCalledTimes(2)
})

test('a screen that opens at the top does not jump down by itself', () => {
  const { hook, scrollToEnd } = mount('top')
  act(() => hook.result.current.onContentSizeChange())
  expect(scrollToEnd).not.toHaveBeenCalled()
})

// #896: the timeline's scroller is taken off the screen while a file is viewed and put back after.
// The reader comes back to the place they left — not to the top, not to the latest message.
test('a scroller put back on the screen returns to the place the reader left', () => {
  const { hook } = mount()
  act(() => hook.result.current.onContentSizeChange())
  act(() => hook.result.current.onScroll(scrolled(600)))
  act(() => hook.result.current.onScroll(scrolled(240)))
  // The view is replaced (a file opens) and comes back as a new scroller, at its top.
  const scrollTo = vi.fn()
  const scrollToEnd = vi.fn()
  hook.result.current.ref.current = { scrollTo, scrollToEnd } as never
  // It starts short and grows as its rows are drawn: a short list reads as «at the end», and its
  // first events at the top are not the reader leaving the place.
  act(() => hook.result.current.onScroll(scrolled(0)))
  act(() => hook.result.current.onContentSizeChange(300, 200))
  act(() => hook.result.current.onScroll(short(0)))
  act(() => hook.result.current.onContentSizeChange(300, 500))
  expect(scrollToEnd).not.toHaveBeenCalled()
  // Tall enough to hold the place (240 + the 400 of the viewport) — the reader is there.
  act(() => hook.result.current.onContentSizeChange(300, 1000))
  expect(scrollTo).toHaveBeenLastCalledWith({ y: 240, animated: false })
  expect(scrollToEnd).not.toHaveBeenCalled()
  act(() => hook.result.current.onScroll(scrolled(240)))
  act(() => hook.result.current.onContentSizeChange(300, 1100))
  expect(scrollTo).toHaveBeenCalledTimes(3)
  // From then on the reader scrolls as before.
  act(() => hook.result.current.onScroll(scrolled(600)))
  act(() => hook.result.current.onContentSizeChange())
  expect(scrollToEnd).toHaveBeenCalledTimes(1)
})

test('a reader who was at the latest message comes back to the latest', () => {
  const { hook } = mount()
  act(() => hook.result.current.onContentSizeChange())
  const scrollTo = vi.fn()
  const scrollToEnd = vi.fn()
  hook.result.current.ref.current = { scrollTo, scrollToEnd } as never
  act(() => hook.result.current.onScroll(scrolled(0)))
  act(() => hook.result.current.onContentSizeChange())
  expect(scrollToEnd).toHaveBeenCalledTimes(1)
  expect(scrollTo).not.toHaveBeenCalled()
})

// #972 (CH-06, R2-09): the person's own send takes the view to the end even from far above, and
// the answer is followed for one window's height — a long answer is read from its top.
test('a send goes to the end and follows the answer for a window, then stops', () => {
  const { hook, scrollToEnd, scrollTo } = mount()
  act(() => hook.result.current.onScroll(scrolled(600)))
  act(() => hook.result.current.onScroll(scrolled(100)))
  expect(hook.result.current.atEnd).toBe(false)
  act(() => hook.result.current.sent())
  expect(scrollToEnd).toHaveBeenLastCalledWith({ animated: true })
  expect(hook.result.current.atEnd).toBe(true)
  // The answer grows: within a window (400) of where the send was (1000) the view keeps up…
  act(() => hook.result.current.onContentSizeChange(300, 1200))
  act(() => hook.result.current.onContentSizeChange(300, 1400))
  expect(scrollToEnd).toHaveBeenCalledTimes(3)
  // …past it the reader is left at the answer's start, and the way down shows what is new.
  act(() => hook.result.current.onContentSizeChange(300, 1500))
  // The view stops with the sent message at the window's top — also when the answer came in
  // one piece and nothing was followed before.
  expect(scrollTo).toHaveBeenLastCalledWith({ y: 992, animated: true })
  act(() => hook.result.current.onContentSizeChange(300, 1900))
  expect(scrollTo).toHaveBeenCalledTimes(1)
  expect(scrollToEnd).toHaveBeenCalledTimes(3)
  expect(hook.result.current.atEnd).toBe(false)
  expect(hook.result.current.fresh).toBe(true)
})

// Live on a phone: the answer was a little taller than the window, the screen's own scroll to its
// start read as «back at the end», and the view ran on to the end after all.
test('parked at an answer’s start, the view stays until the reader moves it', () => {
  const { hook, scrollToEnd } = mount()
  act(() => hook.result.current.onScroll(scrolled(600)))
  act(() => hook.result.current.sent())
  act(() => hook.result.current.onContentSizeChange(300, 1450))
  const calls = scrollToEnd.mock.calls.length
  // The screen's own move lands near the end: not the reader's.
  act(() => hook.result.current.onScroll(scrolled(1010, 1450)))
  act(() => hook.result.current.onContentSizeChange(300, 1900))
  expect(scrollToEnd).toHaveBeenCalledTimes(calls)
  expect(hook.result.current.atEnd).toBe(false)
  // The reader takes the list to its end: following is theirs again.
  act(() => hook.result.current.onScrollBeginDrag())
  act(() => hook.result.current.onScroll(scrolled(1500, 1900)))
  act(() => hook.result.current.onContentSizeChange(300, 2000))
  expect(scrollToEnd).toHaveBeenCalledTimes(calls + 1)
})

// C2-04: a chat opened at a found message shows that place and stays there while more arrives.
test('the view goes to a place inside the transcript and stays', () => {
  const { hook, scrollToEnd, scrollTo } = mount('top')
  act(() => hook.result.current.goTo(520))
  expect(scrollTo).toHaveBeenLastCalledWith({ y: 512, animated: false })
  // Still being laid out: the place is asked for again (Android drops the first ask)…
  act(() => hook.result.current.onContentSizeChange(300, 1400))
  expect(scrollTo).toHaveBeenCalledTimes(2)
  // …but not once the reader has taken the list in hand.
  act(() => hook.result.current.onScrollBeginDrag())
  act(() => hook.result.current.onContentSizeChange(300, 1500))
  expect(scrollTo).toHaveBeenCalledTimes(2)
  expect(scrollToEnd).not.toHaveBeenCalled()
  expect(hook.result.current.atEnd).toBe(false)
})

// C3-06: an earlier page landing above the reader is not «something new below».
test('growth while an earlier page lands raises nothing new', () => {
  const { hook } = mount()
  act(() => hook.result.current.onScroll(scrolled(600)))
  act(() => hook.result.current.onScroll(scrolled(100)))
  act(() => hook.result.current.settle())
  act(() => hook.result.current.onContentSizeChange(300, 1800))
  expect(hook.result.current.fresh).toBe(false)
})

// #1303: rows built above take as long as they take; the chat's own end tells what is new.
test('a list that grew with the same end has nothing new below', () => {
  const hook = renderHook(({ end }) => useFollowEnd('end', end), {
    initialProps: { end: { id: 'a' } },
  })
  act(() => hook.result.current.onContentSizeChange(300, 1000))
  act(() => hook.result.current.onScroll(scrolled(600)))
  act(() => hook.result.current.onScroll(scrolled(100)))
  act(() => hook.result.current.onContentSizeChange(300, 1800))
  expect(hook.result.current.fresh).toBe(false)
  hook.rerender({ end: { id: 'b' } })
  act(() => hook.result.current.onContentSizeChange(300, 1900))
  expect(hook.result.current.fresh).toBe(true)
})

test('an answer taller than the window, come in one piece, is new below', () => {
  const hook = renderHook(({ end }) => useFollowEnd('end', end), {
    initialProps: { end: { id: 'a' } },
  })
  hook.result.current.ref.current = { scrollTo: vi.fn(), scrollToEnd: vi.fn() } as never
  act(() => hook.result.current.onContentSizeChange(300, 1000))
  act(() => hook.result.current.onScroll(scrolled(600)))
  act(() => hook.result.current.sent())
  hook.rerender({ end: { id: 'b' } })
  act(() => hook.result.current.onContentSizeChange(300, 1900))
  expect(hook.result.current.atEnd).toBe(false)
  expect(hook.result.current.fresh).toBe(true)
})

// C2-12: the chat hidden behind an opened file has no height — that is not a lower window.
test('a hidden scroller’s zero height moves nothing', () => {
  const { hook, scrollToEnd } = mount()
  const laid = (height: number) => ({ nativeEvent: { layout: { height } } }) as never
  act(() => hook.result.current.onLayout(laid(400)))
  act(() => hook.result.current.onLayout(laid(0)))
  act(() => hook.result.current.onLayout(laid(400)))
  expect(scrollToEnd).not.toHaveBeenCalled()
})

// Asked again: the stopped turn leaves the list (it gets shorter), then the new answer grows.
test('after «ask again» the view stops at the new request, not inside its answer', () => {
  const { hook, scrollTo } = mount()
  act(() => hook.result.current.onScroll(scrolled(600)))
  act(() => hook.result.current.sent())
  // The list was 1000 tall; the old turn (300) is dropped, the request comes back, the answer grows.
  act(() => hook.result.current.onContentSizeChange(300, 700))
  act(() => hook.result.current.onContentSizeChange(300, 760))
  act(() => hook.result.current.onContentSizeChange(300, 1900))
  expect(scrollTo).toHaveBeenLastCalledWith({ y: 692, animated: true })
})

// #972 (R2-06): opening a turn's steps while at the end must not throw the reader to the end.
test('what the person opens or closes moves nothing; the next growth is followed again', () => {
  const { hook, scrollToEnd } = mount()
  act(() => hook.result.current.onScroll(scrolled(600)))
  act(() => hook.result.current.own())
  act(() => hook.result.current.onContentSizeChange(300, 1030))
  expect(scrollToEnd).not.toHaveBeenCalled()
  expect(hook.result.current.atEnd).toBe(true)
  act(() => hook.result.current.onContentSizeChange(300, 1060))
  expect(scrollToEnd).toHaveBeenCalledTimes(1)
  // Opened far past the window: the end is out of sight now, and the way down shows.
  act(() => hook.result.current.own())
  act(() => hook.result.current.onContentSizeChange(300, 1600))
  expect(scrollToEnd).toHaveBeenCalledTimes(1)
  expect(hook.result.current.atEnd).toBe(false)
})

// Found live on a phone (#972): a chat shorter than the window was never scrolled, so opening a
// turn's steps read as «the end is far away» and the way down showed over a chat all in sight.
test('opening something in a chat that fits the window shows no way down', () => {
  const { hook, scrollToEnd } = mount()
  const layout = (height: number) => ({ nativeEvent: { layout: { height } } }) as never
  act(() => hook.result.current.onLayout(layout(800)))
  act(() => hook.result.current.onContentSizeChange(300, 400))
  act(() => hook.result.current.own())
  act(() => hook.result.current.onContentSizeChange(300, 600))
  expect(hook.result.current.atEnd).toBe(true)
  // Opened past the window's height: now the end is out of sight.
  act(() => hook.result.current.own())
  act(() => hook.result.current.onContentSizeChange(300, 1200))
  expect(hook.result.current.atEnd).toBe(false)
  expect(scrollToEnd).toHaveBeenCalledTimes(1)
})

// Found live on a phone (#972): the queue's strip appeared over the composer, the list got lower,
// and the running line slipped under its edge — nothing had grown, so nothing followed.
test('a window that gets lower keeps the end in sight for a reader who is at the end', () => {
  const { hook, scrollToEnd } = mount()
  const layout = (height: number) => ({ nativeEvent: { layout: { height } } }) as never
  act(() => hook.result.current.onLayout(layout(800)))
  act(() => hook.result.current.onLayout(layout(630)))
  expect(scrollToEnd).toHaveBeenCalledTimes(1)
  // A reader who scrolled up is left where they are.
  act(() => hook.result.current.onScroll(scrolled(600)))
  act(() => hook.result.current.onScroll(scrolled(100)))
  act(() => hook.result.current.onLayout(layout(300)))
  expect(scrollToEnd).toHaveBeenCalledTimes(1)
})

// #1216: a long list of steps is folded by its head, held at the top of the view: the view goes
// back to the head's own place, and stays there while what was below it moves up.
test('something folded from its middle leaves the view at its head', () => {
  const { hook, scrollTo, scrollToEnd } = mount()
  act(() => hook.result.current.onScroll(scrolled(4000, 6000)))
  act(() => hook.result.current.onScroll(scrolled(3000, 6000)))
  act(() => hook.result.current.fold(200))
  expect(scrollTo).toHaveBeenCalledWith({ y: 200, animated: false })
  act(() => hook.result.current.onContentSizeChange(300, 1500))
  expect(hook.result.current.atEnd).toBe(false)
  act(() => hook.result.current.onContentSizeChange(300, 1600))
  expect(scrollToEnd).not.toHaveBeenCalled()
})

test('something folded with its head in sight moves nothing', () => {
  const { hook, scrollTo } = mount()
  act(() => hook.result.current.onScroll(scrolled(100, 6000)))
  act(() => hook.result.current.fold(200))
  expect(scrollTo).not.toHaveBeenCalled()
})

test('the part in view is the list’s end while it is followed, then the reader’s place (#1295)', () => {
  const { hook, scrollTo } = mount()
  const { result } = hook
  expect(result.current.inView()).toBeNull()
  act(() => result.current.onLayout({ nativeEvent: { layout: { height: 400 } } } as never))
  act(() => result.current.onContentSizeChange(300, 5000))
  expect(result.current.inView()).toEqual({ top: 4600, bottom: 5000 })
  act(() => result.current.shift(50))
  expect(scrollTo).not.toHaveBeenCalled()
  act(() => result.current.onScroll(scrolled(4600, 5000)))
  act(() => result.current.onScrollBeginDrag())
  act(() => result.current.onScroll(scrolled(1000, 5000)))
  expect(result.current.inView()).toEqual({ top: 1000, bottom: 1400 })
  act(() => result.current.shift(50))
  expect(scrollTo).toHaveBeenCalledWith({ y: 1050, animated: false })
})

test('a picture taking its height below the reader is no news; a message after it is (#1295)', () => {
  vi.useFakeTimers()
  const { hook } = mount()
  const { result } = hook
  act(() => result.current.onContentSizeChange(300, 1000))
  act(() => result.current.onScroll(scrolled(600)))
  act(() => result.current.onScrollBeginDrag())
  act(() => result.current.onScroll(scrolled(100)))
  act(() => result.current.settle(500))
  act(() => result.current.onContentSizeChange(300, 1300))
  expect(result.current.fresh).toBe(false)
  vi.advanceTimersByTime(600)
  act(() => result.current.onContentSizeChange(300, 1400))
  expect(result.current.fresh).toBe(true)
  vi.useRealTimers()
})
