// @vitest-environment jsdom
// #1243: notifications of a chat, a project or a computer turned off on the phone.
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import {
  ICON_NAMES,
  InstallSwitcherSheet,
  MuteSheet,
  NativeProvider,
  type IconSet,
  type MuteView,
} from '../src/native/index.ts'
import {
  ProjectActionsSheet,
  SessionActionsSheet,
  SessionsScreen,
  ViewMenu,
} from '../src/native/screens/buffcode/index.ts'
import { machine, projects, sessions } from '../stories/mobile/fixtures-buffcode.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const wrap = (node: React.ReactNode, locale: 'ru' | 'en' = 'ru') =>
  render(
    <NativeProvider icons={icons} locale={locale}>
      {node}
    </NativeProvider>,
  )
const project: MuteView = { scope: 'project', name: 'Shop', until: 'завтра, 8:00' }

test('a chat’s menu says how its notifications are, and where they were turned off', () => {
  const onNotices = vi.fn()
  const menu = (mute: MuteView | null) => (
    <SessionActionsSheet session={sessions[0]!} mute={mute} onNotices={onNotices} />
  )
  wrap(menu(null))
  fireEvent.click(screen.getByText('Включены'))
  expect(onNotices).toHaveBeenCalledOnce()
  cleanup()
  wrap(menu({ scope: 'chat', name: 'Поиск', until: '15:40' }))
  expect(screen.getByText('Выключены до 15:40')).toBeTruthy()
  cleanup()
  wrap(menu(project))
  expect(screen.getByText('Выключены для проекта «Shop» до завтра, 8:00')).toBeTruthy()
})

test('a machine that cannot turn them off offers nothing', () => {
  wrap(
    <>
      <SessionActionsSheet session={sessions[0]!} onRename={() => {}} />
      <ProjectActionsSheet name="Shop" onDetails={() => {}} />
      <ViewMenu />
    </>,
  )
  expect(screen.queryByText('Уведомления')).toBeNull()
})

test('the sheet offers the three terms; turning on is there once they are off', () => {
  const onMute = vi.fn()
  const onUnmute = vi.fn()
  const sheet = (mute: MuteView | null) => (
    <MuteSheet
      target="chat"
      name="Поиск"
      mute={mute}
      morning="завтра, 8:00"
      onMute={onMute}
      onUnmute={onUnmute}
    />
  )
  wrap(sheet(null))
  expect(screen.queryByText('Включить')).toBeNull()
  fireEvent.click(screen.getByText('На час'))
  fireEvent.click(screen.getByText('До завтра, 8:00'))
  fireEvent.click(screen.getByText('Пока не включу'))
  expect(onMute.mock.calls.map((c) => c[0])).toEqual(['hour', 'morning', 'always'])
  cleanup()
  wrap(sheet({ scope: 'chat', name: 'Поиск' }))
  fireEvent.click(screen.getByText('Включить'))
  expect(onUnmute).toHaveBeenCalledOnce()
})

test('turned off for the project or the computer: the chat’s sheet only says where to turn it on', () => {
  wrap(<MuteSheet target="chat" name="Поиск" mute={project} morning="" />)
  expect(screen.getByText('Включить их можно в меню проекта.')).toBeTruthy()
  expect(screen.queryByText('На час')).toBeNull()
  cleanup()
  wrap(
    <MuteSheet target="project" name="Shop" mute={{ scope: 'machine', name: 'mac' }} morning="" />,
    'en',
  )
  expect(screen.getByText('Shop · Off for “mac”')).toBeTruthy()
  expect(screen.getByText(/Turn them on in the settings/)).toBeTruthy()
})

test('a silenced chat and computer are marked in the lists, and a screen reader hears it', () => {
  wrap(
    <SessionsScreen
      install={machine}
      status={{ kind: 'online' }}
      project={projects[0]!}
      sessions={[{ ...sessions[0]!, muted: true }, sessions[1]!]}
    />,
  )
  expect(document.querySelectorAll('[data-icon="bellOff"]')).toHaveLength(1)
  expect(screen.getByLabelText(/уведомления выключены/)).toBeTruthy()
  cleanup()
  wrap(<InstallSwitcherSheet installs={[{ ...machine, muted: true }]} currentId={machine.id} />)
  expect(document.querySelectorAll('[data-icon="bellOff"]')).toHaveLength(1)
  expect(screen.getByLabelText(/уведомления выключены/)).toBeTruthy()
})
