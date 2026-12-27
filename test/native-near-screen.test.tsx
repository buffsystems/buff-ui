// @vitest-environment jsdom
// #1295: a chat's picture asks for its preview when the reader comes near it, not when the chat opens.
import { act, cleanup, render, renderHook, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import {
  NearRowView,
  NearScreenProvider,
  useNearArea,
  type NearArea,
} from '../src/native/near-screen.tsx'
import { NativeProvider, Prose, ProseFilesContext } from '../src/native/index.ts'
import { SentPictures } from '../src/native/screens/buffcode/sent-file.tsx'
import { UserTurn } from '../src/native/screens/buffcode/timeline-parts.tsx'
import { storyIcons } from '../stories/mobile/icons.ts'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => (cleanup(), vi.useRealTimers()))

/** A node that lies at `y` of the list's content. */
const at = (y: number, height = 100) => ({
  current: {
    measureLayout: (_: unknown, ok: (x: number, y: number, w: number, h: number) => void) =>
      ok(0, y, 300, height),
  } as never,
})

function list(top: number | null) {
  const view = { top }
  const scrollBy = vi.fn()
  const { result } = renderHook(() =>
    useNearArea({
      content: () => ({}),
      shown: () => (view.top === null ? null : { top: view.top, bottom: view.top + 400 }),
      scrollBy,
      settling: () => undefined,
    }),
  )
  return { near: result.current, view, scrollBy }
}

const laidOut = (near: ReturnType<typeof useNearArea>) => {
  near.onLaidOut()
  vi.runAllTimers()
}

test('what is on the screen or within a screen of it is near, the rest waits for the scroll', () => {
  const { near, view } = list(2000)
  const seen: string[] = []
  near.area.watch(at(100), () => seen.push('far above'))
  near.area.watch(at(1650), () => seen.push('a little above'))
  near.area.watch(at(2100), () => seen.push('shown'))
  near.area.watch(at(2900), () => seen.push('far below'))
  laidOut(near)
  expect(seen).toEqual(['a little above', 'shown'])
  view.top = 1950
  near.onScroll()
  expect(seen).toHaveLength(2)
  view.top = 550
  near.onScroll()
  expect(seen).toEqual(['a little above', 'shown', 'far above'])
  laidOut(near)
  expect(seen).toHaveLength(3)
})

test('a list not laid out yet asks for nothing; one that cannot measure hides nothing', () => {
  const { near, view } = list(null)
  const seen: string[] = []
  near.area.watch(at(0), () => seen.push('a'))
  near.area.watch({ current: {} as never }, () => seen.push('no measure'))
  vi.runAllTimers()
  expect(seen).toEqual([])
  view.top = 0
  laidOut(near)
  expect(seen).toEqual(['a', 'no measure'])
})

test('while the list is being laid out its end passes pictures nobody sees', () => {
  const { near, view } = list(0)
  const seen: string[] = []
  near.area.watch(at(100), () => seen.push('passed'))
  near.area.watch(at(5100), () => seen.push('at the end'))
  near.onLaidOut()
  vi.advanceTimersByTime(100)
  view.top = 5000
  near.onScroll()
  near.onLaidOut()
  vi.advanceTimersByTime(150)
  expect(seen).toEqual([])
  vi.advanceTimersByTime(100)
  expect(seen).toEqual(['at the end'])
})

test('a picture above the view that grew in the row being read leaves the text where it was', () => {
  const { near, scrollBy } = list(1000)
  const row = at(200, 2000)
  near.area.resized(at(600, 300), row, 120)
  expect(scrollBy).toHaveBeenCalledWith(120)
  scrollBy.mockClear()
  // In sight; in a row wholly above (the list keeps itself); while the list flies.
  near.area.resized(at(900, 300), row, 120)
  near.area.resized(at(600, 300), at(500, 420), 120)
  near.onFly(true)
  near.area.resized(at(600, 300), row, 120)
  expect(scrollBy).not.toHaveBeenCalled()
})

/** An area that says «near» when told to. */
function byHand() {
  const waiting = new Set<() => void>()
  const settling = vi.fn()
  const area: NearArea = {
    watch: (_, near) => (waiting.add(near), () => void waiting.delete(near)),
    resized: () => undefined,
    settling,
  }
  return { settling, area, come: () => act(() => [...waiting].forEach((near) => near())) }
}

test('a text’s picture is asked for once it is near; till then its place is held', () => {
  const { area, come, settling } = byHand()
  const picture = vi.fn((_: string, near: boolean) => (near ? { uri: 'data:x' } : undefined))
  const { container } = render(
    <NativeProvider icons={storyIcons}>
      <NearScreenProvider value={area}>
        <ProseFilesContext.Provider value={{ fileOf: () => null, open: () => {}, picture }}>
          <NearRowView>
            <Prose markdown={'![A](a.png)\n\n![W](https://example.com/w.png)'} />
          </NearRowView>
        </ProseFilesContext.Provider>
      </NearScreenProvider>
    </NativeProvider>,
  )
  expect(picture.mock.calls.every(([, near]) => !near)).toBe(true)
  expect(container.querySelector('img')).toBeNull()
  expect(screen.getByLabelText('A').getAttribute('aria-busy')).toBe('true')
  settling.mockClear()
  come()
  expect(settling).toHaveBeenCalled()
  expect([...container.querySelectorAll('img')].map((i) => i.getAttribute('src'))).toEqual([
    'data:x',
    'https://example.com/w.png',
  ])
})

test('a tile says it is near once, by its file; outside of a list — at once', () => {
  const { area, come } = byHand()
  const onNear = vi.fn()
  const file = { id: 'f1', path: 'a.png', name: 'a.png', mime: 'image/png', bytes: 9 }
  const tiles = <SentPictures files={[file]} onNear={onNear} />
  render(
    <NativeProvider icons={storyIcons}>
      <NearScreenProvider value={area}>{tiles}</NearScreenProvider>
    </NativeProvider>,
  )
  expect(onNear).not.toHaveBeenCalled()
  come()
  expect(onNear.mock.calls).toEqual([['f1']])
  cleanup()
  render(<NativeProvider icons={storyIcons}>{tiles}</NativeProvider>)
  expect(onNear).toHaveBeenCalledTimes(2)
})

test('a sent picture whose preview is awaited holds a tile, not its name', () => {
  const onNear = vi.fn()
  render(
    <NativeProvider icons={storyIcons} locale="en">
      <UserTurn
        text="look"
        when=""
        attachments={[{ id: 'm:f0', name: 'photo.jpg', size: 9, kind: 'image', pending: true }]}
        onNearPicture={onNear}
      />
    </NativeProvider>,
  )
  expect(screen.queryByText('photo.jpg')).toBeNull()
  expect(screen.getByLabelText(/photo\.jpg/).getAttribute('aria-busy')).toBe('true')
  expect(onNear).toHaveBeenCalledWith('m:f0')
})
