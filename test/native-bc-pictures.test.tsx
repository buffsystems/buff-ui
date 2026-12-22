// @vitest-environment jsdom
// Buff Code on the phone (#1033): the agent's pictures are tiles that open the picture, in one
// wrapping row; a picture without a small view stays a file's card, as any other file.
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { ICON_NAMES, NativeProvider, type IconSet } from '../src/native/index.ts'
import { TimelinePart } from '../src/native/screens/buffcode/timeline-parts.tsx'
import { groupPictures } from '../src/shared/index.ts'
import type { TimelineItem } from '../src/shared/chat-model.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const wrap = (children: ReactNode, locale: 'ru' | 'en' = 'en') => (
  <NativeProvider icons={icons} locale={locale}>
    {children}
  </NativeProvider>
)
const file = (id: string, name: string, more: Record<string, unknown> = {}): TimelineItem =>
  ({ kind: 'file', id, path: name, name, mime: 'image/png', bytes: 2048, ...more }) as TimelineItem
const PIXEL = 'data:image/png;base64,AA=='

test('files handed over one after another: pictures with a small view fold into one row', () => {
  const rows = groupPictures([
    { kind: 'user', id: 'u', text: 'draw', when: '' },
    file('a', 'a.png', { preview: PIXEL }),
    file('b', 'b.png', { pending: true }),
    file('c', 'c.pdf', { mime: 'application/pdf' }),
    file('d', 'd.png', { preview: PIXEL }),
    // No small view and none on its way: a card.
    file('e', 'e.png'),
  ])
  expect(rows.map((row) => row.kind)).toEqual(['user', 'pictures', 'file', 'pictures', 'file'])
  const first = rows[1]!
  expect(first.id).toBe('a')
  expect(first.kind === 'pictures' && first.files.map((f) => f.id)).toEqual(['a', 'b'])
})

test('a row of pictures: every tile opens its own file; one on its way holds its place', () => {
  const open = vi.fn()
  const [row] = groupPictures([
    file('a', 'cat.png', { preview: PIXEL }),
    file('b', 'dog.png', { pending: true }),
  ])
  render(wrap(<TimelinePart item={row!} onOpenSent={open} />))
  const tiles = screen.getAllByRole('button')
  expect(tiles.map((tile) => tile.getAttribute('aria-label'))).toEqual([
    'Open picture: cat.png',
    'Open picture: dog.png',
  ])
  expect(tiles[0]!.querySelector('img')).toBeTruthy()
  expect(tiles[1]!.querySelector('img')).toBeNull()
  expect(tiles[1]!.getAttribute('aria-busy')).toBe('true')
  fireEvent.click(tiles[1]!)
  expect(open).toHaveBeenCalledWith({ path: 'dog.png', name: 'dog.png', mime: 'image/png' })
  // No file's card beside a tile: the name is in the viewer the tile opens.
  expect(screen.queryByText('cat.png')).toBeNull()
})

test('a picture without a small view, and any other file, is the file’s card', () => {
  render(
    wrap(
      <TimelinePart item={file('e', 'huge.png', { bytes: 48_000_000 })} onOpenSent={() => {}} />,
      'ru',
    ),
  )
  expect(screen.getByRole('button', { name: 'Файл для вас: huge.png' })).toBeTruthy()
  expect(screen.getByText('huge.png')).toBeTruthy()
})

test('the person’s own pictures are tiles too and open whole; a document stays named', () => {
  const open = vi.fn()
  render(
    wrap(
      <TimelinePart
        item={{
          kind: 'user',
          id: 'u',
          text: 'look',
          when: '10:00',
          attachments: [
            { id: 'p', name: 'photo.png', size: 10, kind: 'image', preview: PIXEL },
            { id: 'd', name: 'notes.pdf', size: 10, kind: 'file' },
          ],
        }}
        onOpenPicture={open}
      />,
    ),
  )
  fireEvent.click(screen.getByRole('button', { name: 'Open picture: photo.png' }))
  expect(open).toHaveBeenCalledWith({ name: 'photo.png', uri: PIXEL })
  expect(screen.getByText('notes.pdf')).toBeTruthy()
})

// #1201: a file the person sent opens — a press on its chip hands it to the host, which shows it;
// a text block whose words came with the message still reads in place.
test('a sent file’s chip hands the file to the host; a text block with its words reads in place', () => {
  const open = vi.fn()
  const item = {
    kind: 'user',
    id: 'u1',
    text: 'see [File 1: report.pdf] and [Text 2: 2 lines]',
    when: '',
    attachments: [
      { id: 'u1:f0', name: 'report.pdf', size: 3, kind: 'file', mark: 1 },
      { id: 'u1:f1', name: 'Pasted text', size: 5, kind: 'text', mark: 2, lines: 2, text: 'a\nb' },
    ],
  } as TimelineItem
  render(wrap(<TimelinePart item={item} onOpenAttachment={open} />))
  fireEvent.click(screen.getAllByRole('button', { name: /report\.pdf/ }).at(-1)!)
  expect(open).toHaveBeenCalledWith(expect.objectContaining({ id: 'u1:f0' }))
  fireEvent.click(screen.getAllByRole('button', { name: /Pasted text/ }).at(-1)!)
  expect(open).toHaveBeenCalledTimes(1)
})
