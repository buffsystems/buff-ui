// @vitest-environment jsdom
// #1233: the phone's lists say how many answers came since a chat was last looked at.
import { afterEach, expect, test } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { ICON_NAMES, NativeProvider, type IconSet } from '../src/native/index.ts'
import { SessionGroups } from '../src/native/screens/buffcode/sessions.tsx'
import { StartDrawerPart } from '../src/native/screens/sidebar-start.tsx'
import type { BcSession } from '../src/shared/chat-model.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const show = (children: ReactNode) =>
  render(
    <NativeProvider icons={icons} locale="ru">
      {children}
    </NativeProvider>,
  )
const session = (id: string, more: Partial<BcSession> = {}): BcSession => ({
  id,
  projectId: 'p',
  title: `Чат ${id}`,
  origin: 'phone',
  when: '1 минуту назад',
  group: 'today',
  ...more,
})

test('a row shows the number and says it aloud; a seen chat shows none', () => {
  show(<SessionGroups sessions={[session('a', { unread: 3 }), session('b')]} />)
  expect(screen.getByText('3')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Чат a, Новых ответов: 3' })).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Чат b' })).toBeTruthy()
})

test('a working chat keeps its number; past 99 it is «99+»', () => {
  show(<SessionGroups sessions={[session('a', { unread: 128, running: true })]} />)
  expect(screen.getByText('99+')).toBeTruthy()
  expect(screen.getByText('1 минуту назад · работает')).toBeTruthy()
})

test("an automation's row sums its runs", () => {
  const run = { automation: 'bills', title: 'Счета' }
  show(
    <SessionGroups
      sessions={[
        session('a', { run, unread: 1 }),
        session('b', { run, unread: 2 }),
        session('c', { run }),
      ]}
    />,
  )
  expect(screen.getByRole('button', { name: 'Счета, Новых ответов: 3' })).toBeTruthy()
})

test('the start drawer shows it too', () => {
  show(
    <StartDrawerPart
      signedIn
      recents={[
        {
          id: 'a',
          title: 'Отчёт',
          when: '14:02',
          place: 'Buff',
          installId: 'm',
          projectId: 'p',
          unread: 2,
        },
      ]}
      onSelectRecent={() => undefined}
    />,
  )
  expect(screen.getByRole('button', { name: 'Отчёт, Новых ответов: 2' })).toBeTruthy()
})
