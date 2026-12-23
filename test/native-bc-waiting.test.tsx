// @vitest-environment jsdom
// #1232: a chat that waits for the person says so in every list of the phone — its turn is still
// going, so «waits» comes before «works» — by a word and by the drawer's question mark.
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
const show = (children: ReactNode, locale: 'ru' | 'en' = 'ru') =>
  render(
    <NativeProvider icons={icons} locale={locale}>
      {children}
    </NativeProvider>,
  )
const marks = () => document.querySelectorAll('[data-icon="circleHelp"]').length
const session = (more: Partial<BcSession> = {}): BcSession => ({
  id: 's',
  projectId: 'p',
  title: 'Кнопка отзыва',
  origin: 'phone',
  when: '1 минуту назад',
  group: 'today',
  ...more,
})

test('a chat that waits for an answer says it instead of «работает» and «ждёт фоновую задачу»', () => {
  for (const more of [{ running: true }, { background: true }, {}]) {
    show(<SessionGroups sessions={[session({ ...more, attention: 1 })]} />)
    expect(screen.getByText('1 минуту назад · ждёт вашего ответа')).toBeTruthy()
    expect(marks()).toBe(1)
    cleanup()
  }
})

test('a chat at work has no question mark', () => {
  show(<SessionGroups sessions={[session({ running: true })]} />)
  expect(screen.getByText('1 минуту назад · работает')).toBeTruthy()
  expect(marks()).toBe(0)
})

test('an automation’s row says it when any of its runs waits, not only the newest', () => {
  const run = { automation: 'a', title: 'Сводка' }
  show(
    <SessionGroups
      sessions={[
        session({ id: 'new', running: true, run }),
        session({ id: 'old', running: true, attention: 1, run }),
      ]}
    />,
  )
  expect(screen.getByText(/ждёт вашего ответа/)).toBeTruthy()
  expect(screen.queryByText(/работает/)).toBeNull()
  expect(marks()).toBe(1)
})

test('the start drawer says it beside the place, over «at work»', () => {
  const recent = { id: 's', title: 'Чат', when: '14:02', installId: 'm', projectId: 'p' }
  show(
    <StartDrawerPart
      signedIn
      recents={[{ ...recent, place: 'laptop', running: true, attention: true }]}
    />,
  )
  expect(screen.getByText('laptop · 14:02 · ждёт вашего ответа')).toBeTruthy()
  expect(marks()).toBe(1)
})

test('in English too', () => {
  show(<SessionGroups sessions={[session({ running: true, attention: 1 })]} />, 'en')
  expect(screen.getByText('1 минуту назад · waiting for your answer')).toBeTruthy()
})
