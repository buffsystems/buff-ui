// @vitest-environment jsdom
// #1201: an attachment opened on the phone — from its chip or its mark in the box, or from a sent
// message — shows itself in a sheet: a picture, a text whole, any other file by its size.
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { AttachmentSheet, ICON_NAMES, NativeProvider, type IconSet } from '../src/native/index.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const wrap = (children: ReactNode) => (
  <NativeProvider icons={icons} locale="ru">
    {children}
  </NativeProvider>
)

test('a pasted text is read whole; «Развернуть в сообщение» and «Убрать» close the sheet', () => {
  const did: string[] = []
  render(
    wrap(
      <AttachmentSheet
        name="Вставленный текст"
        shown={{ view: 'text', text: 'one\ntwo' }}
        onClose={() => did.push('close')}
        onExpand={() => did.push('expand')}
        onRemove={() => did.push('remove')}
      />,
    ),
  )
  expect(
    screen.getByText((_, el) => el?.textContent === 'one\ntwo' && el.children.length === 0),
  ).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Развернуть в сообщение' }))
  expect(did).toEqual(['expand', 'close'])
  fireEvent.click(screen.getByRole('button', { name: 'Убрать' }))
  expect(did).toEqual(['expand', 'close', 'remove', 'close'])
})

test('a file that is not text says its size; a sent one is only shared', () => {
  const onShare = vi.fn()
  render(
    wrap(
      <AttachmentSheet
        name="report.pdf"
        shown={{ view: 'file', size: '120 КБ' }}
        onClose={() => {}}
        onShare={onShare}
      />,
    ),
  )
  expect(screen.getByText(/120 КБ/)).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Убрать' })).toBeNull()
  expect(screen.queryByRole('button', { name: 'Развернуть в сообщение' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Поделиться' }))
  expect(onShare).toHaveBeenCalledTimes(1)
})

test('a picture is shown; no expand for it', () => {
  render(
    wrap(
      <AttachmentSheet
        name="a.png"
        shown={{ view: 'picture', src: 'data:image/png;base64,AA==' }}
        onClose={() => {}}
        onExpand={() => {}}
      />,
    ),
  )
  expect(screen.getByLabelText('a.png')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Развернуть в сообщение' })).toBeNull()
})
