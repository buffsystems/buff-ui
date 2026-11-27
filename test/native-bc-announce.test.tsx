// @vitest-environment jsdom
// What a chat says aloud (#972: R2-17, R23-02): the agent waits for an answer; how a turn ended.
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { AccessibilityInfo } from 'react-native'
import {
  ICON_NAMES,
  NativeProvider,
  SessionScreen,
  type IconSet,
  type Install,
  type SessionScreenProps,
} from '../src/native/index.ts'
import type { TimelineItem } from '../src/native/screens/buffcode/model.ts'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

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
const base: SessionScreenProps = {
  install,
  status: install.status,
  session: { id: 's', projectId: 'p', title: 'S', origin: 'phone', when: '', group: 'today' },
  project: { id: 'p', name: 'shop', path: '/w', sessions: 1 },
  items: [],
}
const turn = (state: 'running' | 'done' | 'stopped' | 'failed'): TimelineItem => ({
  kind: 'activity',
  id: 'u:activity',
  state,
  line: '…',
  rows: [],
})
const show = (props: Partial<SessionScreenProps>) => (
  <NativeProvider icons={icons} locale="ru">
    <SessionScreen {...base} {...props} />
  </NativeProvider>
)

test('a finished turn is said by how it ended; a waiting agent is said once', () => {
  const said = vi.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {})
  const { rerender } = render(show({ running: true, items: [turn('running')] }))
  expect(said).not.toHaveBeenCalled()
  rerender(
    show({
      running: true,
      items: [turn('running')],
      dock: { kind: 'permission', request: { title: 'bun test', patterns: [] } },
    }),
  )
  expect(said).toHaveBeenLastCalledWith('Агент ждёт вашего ответа')
  rerender(show({ running: true, items: [turn('running')] }))
  rerender(show({ running: false, items: [turn('done')] }))
  expect(said).toHaveBeenLastCalledWith('Ответ готов')
  rerender(show({ running: true, items: [turn('running')] }))
  rerender(show({ running: false, items: [turn('stopped')] }))
  expect(said).toHaveBeenLastCalledWith('Ответ остановлен')
  expect(said).toHaveBeenCalledTimes(3)
})
