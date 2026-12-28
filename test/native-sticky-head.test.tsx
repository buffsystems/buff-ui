// @vitest-environment jsdom
// The line of a turn's opened steps stays at the top of the view while they scroll past, and folds
// them from there (#1216) — as a helper card's head does (#1057).
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Animated } from 'react-native'
import { ICON_NAMES, NativeProvider, type IconSet } from '../src/native/index.ts'
import type { TimelineItem } from '../src/native/screens/buffcode/model.ts'
import { TimelinePart } from '../src/native/screens/buffcode/timeline-parts.tsx'
import { StickyScroll } from '../src/native/sticky-scroll.ts'

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet

const TOP = 300
const HEIGHT = 2000
const LINE = 'Работал 1 ч 9 мин'

// jsdom lays nothing out: every node is told to stand at TOP, the chat's content at 0.
const content = document.createElement('div')
Object.defineProperty(content, 'offsetTop', { value: 0 })
document.body.append(content)
beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockReturnValue(TOP)
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(HEIGHT)
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})
/** The measuring answers a moment later, as on a phone. */
const press = (node: HTMLElement) => {
  fireEvent.click(node)
  act(() => void vi.advanceTimersByTime(50))
}

const item: TimelineItem = {
  kind: 'activity',
  id: 'u:activity',
  state: 'done',
  line: LINE,
  rows: [
    { kind: 'step', id: 'a', icon: 'read', verb: 'Прочитал файл', target: 'a.ts', status: 'done' },
  ],
}

function mount() {
  const y = new Animated.Value(0)
  const fold = vi.fn()
  render(
    <NativeProvider icons={icons} locale="ru">
      <StickyScroll.Provider
        value={{ y, content: () => content, onLaidOut: () => () => undefined, fold }}
      >
        <TimelinePart item={item} />
      </StickyScroll.Provider>
    </NativeProvider>,
  )
  const line = () => screen.getByRole('button', { name: LINE })
  const shift = () =>
    Number(/translateY\((-?[\d.]+)px\)/.exec(line().parentElement!.style.transform)?.[1] ?? 0)
  return { fold, line, shift, scroll: (to: number) => act(() => y.setValue(to)) }
}

test('opened, the line follows the scroll within its steps and stops at their end', () => {
  const { line, shift, scroll } = mount()
  scroll(1000)
  expect(shift()).toBe(0)
  press(line())
  expect(shift()).toBe(1000 - TOP)
  scroll(100)
  expect(shift()).toBe(0)
  scroll(TOP + HEIGHT + 500)
  expect(shift()).toBe(HEIGHT)
})

test('a press on the pinned line folds the steps and takes the view back to it', () => {
  const { fold, line, shift, scroll } = mount()
  press(line())
  expect(fold).not.toHaveBeenCalled()
  scroll(1500)
  press(line())
  expect(fold).toHaveBeenCalledWith(TOP)
  expect(screen.queryByText('a.ts')).toBeNull()
  expect(shift()).toBe(0)
})
