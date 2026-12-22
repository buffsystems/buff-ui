// @vitest-environment jsdom
// #1215: a chat whose turn is over while its background task still goes says it will go on by
// itself — in the project's list, in the start drawer and in the chat.
import { afterEach, expect, test } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { ICON_NAMES, NativeProvider, SessionScreen, type IconSet } from '../src/native/index.ts'
import { SessionGroups } from '../src/native/screens/buffcode/sessions.tsx'
import { StartDrawerPart } from '../src/native/screens/sidebar-start.tsx'
import type { BcSession } from '../src/shared/chat-model.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const show = (children: ReactNode, locale: 'ru' | 'en' = 'ru') =>
  render(
    <NativeProvider icons={icons} locale={locale}>
      {children}
    </NativeProvider>,
  )
const session = (more: Partial<BcSession> = {}): BcSession => ({
  id: 's',
  projectId: 'p',
  title: 'Кнопка отзыва',
  origin: 'phone',
  when: '1 минуту назад',
  group: 'today',
  ...more,
})
const install = {
  id: 'm',
  kind: 'machine' as const,
  name: 'laptop',
  status: { kind: 'online' as const },
  attention: 0,
}
const chat = (props: { running?: boolean; background?: boolean }) => (
  <SessionScreen
    install={install}
    status={install.status}
    session={session()}
    project={{ id: 'p', name: 'shop', path: '/w', sessions: 1 }}
    items={[]}
    {...props}
  />
)

test('the list says the chat waits for its background task', () => {
  show(<SessionGroups sessions={[session({ background: true })]} />)
  expect(screen.getByText('1 минуту назад · ждёт фоновую задачу')).toBeTruthy()
})

test('a working chat says only that it works; a finished one says nothing', () => {
  show(<SessionGroups sessions={[session({ running: true, background: true })]} />)
  expect(screen.getByText('1 минуту назад · работает')).toBeTruthy()
  cleanup()
  show(<SessionGroups sessions={[session()]} />)
  expect(screen.getByText('1 минуту назад')).toBeTruthy()
})

test('an automation’s row says it of its newest run', () => {
  const run = { automation: 'a', title: 'Сводка' }
  show(<SessionGroups sessions={[session({ background: true, run })]} />)
  expect(screen.getByText(/ждёт фоновую задачу/)).toBeTruthy()
})

test('the start drawer says it beside the place', () => {
  const recent = { id: 's', title: 'Чат', when: '14:02', installId: 'm', projectId: 'p' }
  show(<StartDrawerPart signedIn recents={[{ ...recent, place: 'laptop', background: true }]} />)
  expect(screen.getByText('laptop · 14:02 · ждёт фоновую задачу')).toBeTruthy()
})

test('the chat says it will go on by itself, and not while it works', () => {
  const { unmount } = show(chat({ background: true }))
  expect(screen.getByText(/Когда она закончится, агент продолжит сам/)).toBeTruthy()
  unmount()
  show(chat({ running: true, background: true }))
  expect(screen.queryByText(/агент продолжит сам/)).toBeNull()
})

test('in English too', () => {
  show(chat({ background: true }), 'en')
  expect(screen.getByText(/The agent will go on by itself/)).toBeTruthy()
})
