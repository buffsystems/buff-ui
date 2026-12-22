// @vitest-environment jsdom
// A tablet is not a stretched phone (#972: FF-08, CH-09): on a wide window a chat keeps its
// transcript and shows what it opens beside it; a phone shows one thing at a time.
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import {
  ICON_NAMES,
  NativeProvider,
  SessionScreen,
  type IconSet,
  type Install,
  type SessionScreenProps,
} from '../src/native/index.ts'

afterEach(() => {
  cleanup()
  setWidth(0)
})

// jsdom lays nothing out, so the window's width is told to the layout's one reader of it.
const window = vi.hoisted(() => ({ width: 0 }))
vi.mock('../src/native/wide.ts', async (original) => ({
  ...(await original<typeof import('../src/native/wide.ts')>()),
  useWide: () => ({ wide: window.width >= 700, twoPane: window.width >= 900 }),
}))
const setWidth = (width: number) => void (window.width = width)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const install: Install = {
  id: 'm',
  kind: 'machine',
  name: 'laptop',
  status: { kind: 'online' },
  attention: 0,
}
const props: SessionScreenProps = {
  install,
  status: install.status,
  session: { id: 's', projectId: 'p', title: 'S', origin: 'phone', when: '', group: 'today' },
  project: { id: 'p', name: 'shop', path: '/w', sessions: 1 },
  items: [{ kind: 'user', id: 'u', text: 'Почини экспорт', when: '14:02' }],
  view: 'files',
  nodes: [{ path: 'README.md', name: 'README.md', kind: 'file', depth: 0 }],
}
const show = (more: Partial<SessionScreenProps> = {}) =>
  render(
    <NativeProvider icons={icons} locale="ru">
      <SessionScreen {...props} {...more} />
    </NativeProvider>,
  )

test('a wide window shows the files beside the transcript', () => {
  setWidth(1180)
  show()
  expect(screen.getByText('README.md')).toBeTruthy()
  expect(screen.getByText('Почини экспорт')).toBeTruthy()
})

test('a phone shows the files in the transcript’s place', () => {
  setWidth(390)
  show()
  expect(screen.getByText('README.md')).toBeTruthy()
  // The chat gives way hidden, not removed (R2-23): its place and what was opened in it stay.
  let node: HTMLElement | null = screen.getByText('Почини экспорт')
  while (node && node.style.display !== 'none') node = node.parentElement
  expect(node).not.toBeNull()
})

// C1-02: «Повторить» stands under the turn — after the partial answer, where the reading ends.
test('a stopped newest turn is asked again from under its answer', () => {
  const onRetry = vi.fn()
  const items: SessionScreenProps['items'] = [
    { kind: 'user', id: 'u', text: 'Почини экспорт', when: '14:02' },
    {
      kind: 'activity',
      id: 'u:activity',
      state: 'stopped',
      line: 'Остановлено вами',
      rows: [],
      retry: true,
    },
    { kind: 'assistant', id: 'a', markdown: 'Начал чинить' },
  ]
  const { unmount } = show({ view: 'session', items, onRetry })
  const button = screen.getByRole('button', { name: 'Повторить' })
  const answer = screen.getByText('Начал чинить')
  expect(answer.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  fireEvent.click(button)
  expect(onRetry).toHaveBeenCalledWith('u:activity')
  unmount()
  // A chat that is only read, or a turn the host did not mark, offers nothing.
  show({ view: 'session', items })
  expect(screen.queryByRole('button', { name: 'Повторить' })).toBeNull()
})

// #1205: the turn's line may be far above — why it stopped by itself is said by the button.
test('a turn that stopped by itself says why beside «Повторить»', () => {
  const items: SessionScreenProps['items'] = [
    {
      kind: 'activity',
      id: 'u:a2:r0:activity',
      state: 'stopped',
      line: 'Работал',
      rows: [],
      retry: true,
      reason: 'Прервано: долго не было ответа',
    },
  ]
  show({ view: 'session', items, onRetry: () => undefined })
  expect(screen.getByText('Прервано: долго не было ответа')).toBeTruthy()
})
