// @vitest-environment jsdom
// #894: the work mode on the phone is one visible switch — Work, Plan, Setup — in the session's
// settings and on the new-session page; the context line over the composer names a mode that is
// not plain work. Setup used to be a lone toggle at the bottom of the session's settings.
import { afterEach, expect, test } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import {
  ICON_NAMES,
  NativeProvider,
  SessionDetailsSheet,
  WorkModeControl,
  type IconSet,
} from '../src/native/index.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const wrap = (children: ReactNode) => (
  <NativeProvider icons={icons} locale="ru">
    {children}
  </NativeProvider>
)
const details = {
  directory: '~/billing',
  origin: 'window' as const,
  created: 'сегодня',
  mcp: [],
  lsp: [],
}

test('the switch offers Work, Plan and Setup, marks the mode in force and picks another', () => {
  const picked: string[] = []
  render(wrap(<WorkModeControl work="setup" onWork={(next) => picked.push(next)} />))
  expect(screen.getByRole('tab', { name: 'Самонастройка' }).getAttribute('aria-selected')).toBe(
    'true',
  )
  fireEvent.click(screen.getByRole('tab', { name: 'Работа' }))
  fireEvent.click(screen.getByRole('tab', { name: 'План' }))
  expect(picked).toEqual(['work', 'plan'])
})

test('a machine without the plan or the setup agent does not offer that mode', () => {
  render(wrap(<WorkModeControl work="work" setup={false} onWork={() => {}} />))
  expect(screen.queryByRole('tab', { name: 'Самонастройка' })).toBeNull()
  expect(screen.getByRole('tab', { name: 'План' })).toBeTruthy()
})

test("the session's settings carry the work mode on top; Setup is no lone toggle any more", () => {
  const picked: string[] = []
  render(
    wrap(
      <SessionDetailsSheet
        details={details}
        model="Buff Large"
        onModel={() => {}}
        work="setup"
        onWork={(next) => picked.push(next)}
      />,
    ),
  )
  expect(screen.getByText('Режим работы')).toBeTruthy()
  expect(screen.queryByText('Режим самонастройки включён')).toBeNull()
  fireEvent.click(screen.getByRole('tab', { name: 'Работа' }))
  expect(picked).toEqual(['work'])
})

// #1072: the model and its thinking are one chip in the opened composer; its sheet holds the
// models, the thinking and the chat's details (what the context line over the composer held).
