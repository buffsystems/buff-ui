// @vitest-environment jsdom
// #1218: between «send» and the new chat the phone says what goes on, how much of the files is up
// and how long it has taken.
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import {
  ICON_NAMES,
  NativeProvider,
  SendingView,
  sendingFiles,
  type Attachment,
  type IconSet,
  type SendingProps,
} from '../src/native/index.ts'
import { elapsedLabel } from '../src/native/screens/buffcode/sending.tsx'

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const show = (props: Omit<SendingProps, 'since' | 'name'>, locale: 'ru' | 'en' = 'ru') =>
  render(
    <NativeProvider icons={icons} locale={locale}>
      <SendingView name="MacBook" since={Date.now()} {...props} />
    </NativeProvider>,
  )

beforeEach(() => void vi.useFakeTimers())
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const file = (size: number, progress?: number): Attachment => ({
  id: String(size),
  name: 'a.png',
  size,
  kind: 'image',
  ...(progress === undefined ? {} : { progress }),
})

test('the share of the files is of their bytes, not of their number', () => {
  expect(sendingFiles([])).toBeUndefined()
  expect(sendingFiles([file(100), file(300)])).toEqual({ total: 2, sent: 0, share: 0 })
  expect(sendingFiles([file(100, 1), file(300, 0.5)])).toEqual({ total: 2, sent: 1, share: 0.625 })
  expect(sendingFiles([file(0, 1)])).toEqual({ total: 1, sent: 1, share: 1 })
})

test('the time reads as a clock', () => {
  expect([-5, 7_400, 102_000, 3_730_000].map(elapsedLabel)).toEqual([
    '0:00',
    '0:07',
    '1:42',
    '1:02:10',
  ])
})

test('the files go up: where to, how many, the bar; the chat is still ahead', () => {
  show({ phase: 'files', files: { total: 2, sent: 1, share: 0.64 } })
  screen.getByText('Загружаем вложения на MacBook')
  screen.getByText('1 из 2')
  screen.getByText('Создание чата')
  expect(document.querySelector('[aria-valuenow="64"]')).not.toBeNull()
})

test('the chat is being made: no share to show, the timer goes on', () => {
  show({ phase: 'chat', files: { total: 2, sent: 2, share: 1 } })
  screen.getByText('Вложения загружены')
  screen.getByText('Создаём чат на MacBook')
  expect(document.querySelector('[aria-valuenow]')).toBeNull()
  screen.getByText('0:00')
  act(() => void vi.advanceTimersByTime(12_000))
  screen.getByText('0:12')
})

test('a message without files has one step; a sleeping machine has its own', () => {
  show({ phase: 'chat' }, 'en')
  screen.getByText('Creating the chat on MacBook')
  expect(screen.queryByText('Attachments uploaded')).toBeNull()
  cleanup()
  show({ phase: 'waking' })
  screen.getByText('MacBook готовится к работе')
  screen.getByText('Сообщение отправится само')
})
