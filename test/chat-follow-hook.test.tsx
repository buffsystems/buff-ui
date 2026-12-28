// @vitest-environment jsdom
// The transcript's scroll rule wired to a scroller (#972): one hook for the web and the window.
import { act, renderHook } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { useTranscriptFollow } from '../src/react/index.ts'

afterEach(() => vi.restoreAllMocks())

function mount(chat?: string) {
  const hook = renderHook((p: { chat?: string | undefined }) => useTranscriptFollow(p.chat), {
    initialProps: { chat },
  })
  const el = {
    scrollTop: 0,
    scrollHeight: 1000,
    clientHeight: 400,
    scrollTo: vi.fn(),
  }
  hook.result.current.scroller.current = el as unknown as HTMLDivElement
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((run) => (run(0), 0))
  return { hook, el }
}

test('growth is followed while the reader is at the end', () => {
  const { hook, el } = mount()
  act(() => hook.result.current.onGrow(true))
  expect(el.scrollTo).toHaveBeenCalledWith({ top: 1000, behavior: 'auto' })
  expect(hook.result.current.view.away).toBe(false)
})

test('a reader who scrolled up is left alone, and told something arrived', () => {
  const { hook, el } = mount()
  el.scrollTop = 600
  act(() => hook.result.current.onScroll())
  el.scrollTop = 100
  act(() => hook.result.current.onScroll())
  expect(hook.result.current.view.away).toBe(true)
  act(() => hook.result.current.onGrow(true))
  expect(el.scrollTo).not.toHaveBeenCalled()
  expect(hook.result.current.view.fresh).toBe(true)
  // The button takes them back.
  act(() => hook.result.current.act({ type: 'toEnd' }))
  expect(el.scrollTo).toHaveBeenCalledTimes(1)
  expect(hook.result.current.view.away).toBe(false)
})

test('another chat in the same view opens at its end, wherever the last one was left (#1306)', () => {
  const { hook, el } = mount('a')
  el.scrollTop = 600
  act(() => hook.result.current.onScroll())
  el.scrollTop = 100
  act(() => hook.result.current.onScroll())
  hook.rerender({ chat: 'a' })
  expect(hook.result.current.view.away).toBe(true)
  hook.rerender({ chat: 'b' })
  expect(hook.result.current.view.away).toBe(false)
  el.scrollHeight = 5000
  act(() => hook.result.current.onGrow(true))
  expect(el.scrollTo).toHaveBeenLastCalledWith({ top: 5000, behavior: 'auto' })
})
