// @vitest-environment jsdom
// #1033: a chat's pictures are small previews of themselves — tiles that open the whole picture —
// not files' cards; what cannot be shown small stays a card; a preview is asked again whenever the
// chat's files may have changed, so a rewritten picture is never shown as it was.
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { ChatHostProvider, SentFiles, type ChatHost } from '../src/react/index.ts'
import { chatWords, type SentFile } from '../src/shared/chat/index.ts'

afterEach(cleanup)

const wrap = (children: ReactNode, more: Partial<ChatHost> = {}) => (
  <ChatHostProvider host={{ t: chatWords('en'), locale: 'en', ...more }}>
    {children}
  </ChatHostProvider>
)
const picture = (id: string, name: string, more: Partial<SentFile> = {}): SentFile => ({
  id,
  path: name,
  name,
  mime: 'image/png',
  bytes: 2048,
  ...more,
})
const report: SentFile = {
  id: 'r',
  path: 'report.pdf',
  name: 'report.pdf',
  mime: 'application/pdf',
  bytes: 9000,
}
const uri = (tag: string) => `data:image/png;base64,${tag}`

test('pictures are tiles in one list, each opening its picture; other files stay cards', async () => {
  const open = vi.fn()
  const links = {
    href: (p: string) => `/f/${p}`,
    open,
    textHref: () => null,
    textOpen: () => undefined,
  }
  const readThumb = vi.fn(async (file: { path: string }) => ({ uri: uri(file.path) }))
  render(
    wrap(
      <SentFiles
        files={[picture('a', 'cat.png'), report, picture('b', 'dog.png')]}
        links={links}
      />,
      {
        readThumb,
      },
    ),
  )
  const list = screen.getByRole('list', { name: 'Pictures' })
  expect(list.querySelectorAll('li')).toHaveLength(2)
  // While a preview is on its way its tile holds the place.
  expect(list.querySelectorAll('.ui-picture__blank')).toHaveLength(2)
  await waitFor(() => expect(list.querySelectorAll('img')).toHaveLength(2))
  expect(list.querySelector('img')!.getAttribute('src')).toBe(uri('cat.png'))
  // The preview is asked, not the file.
  expect(readThumb).toHaveBeenCalledWith({ path: 'cat.png', bytes: 2048 })
  const tile = screen.getByRole('link', { name: 'Open picture: dog.png' })
  expect(tile.getAttribute('href')).toBe('/f/dog.png')
  fireEvent.click(tile)
  expect(open).toHaveBeenCalledWith('dog.png')
  // The name and the download stay with the tile.
  expect(screen.getByRole('button', { name: 'Download: dog.png' })).toBeTruthy()
  expect(list.textContent).toContain('dog.png')
  // The document is a card, outside the pictures.
  expect(document.querySelectorAll('.ui-file-card')).toHaveLength(1)
  expect(list.textContent).not.toContain('report.pdf')
})

test('a picture announced with its size takes its place before it comes; a loaded one — its own', async () => {
  const readThumb = vi.fn(() => new Promise<{ uri: string }>(() => undefined))
  render(
    wrap(
      <SentFiles files={[picture('a', 'wide.png', { width: 1600, height: 1000 })]} links={null} />,
      { readThumb },
    ),
  )
  const tile = screen.getByRole('list', { name: 'Pictures' }).querySelector('li')!
  expect(tile.style.getPropertyValue('--ui-picture-ratio')).toBe('1.6')
})

test('a picture that cannot be shown small falls back to a file’s card', async () => {
  const readThumb = vi.fn(async (file: { path: string }) => {
    if (file.path === 'huge.png') throw new Error('No preview for this file')
    return { uri: uri(file.path) }
  })
  render(
    wrap(<SentFiles files={[picture('a', 'huge.png'), picture('b', 'ok.png')]} links={null} />, {
      readThumb,
    }),
  )
  await waitFor(() => expect(document.querySelectorAll('.ui-file-card')).toHaveLength(1))
  expect(document.querySelector('.ui-file-card')!.textContent).toContain('huge.png')
  expect(screen.getByRole('list', { name: 'Pictures' }).querySelectorAll('li')).toHaveLength(1)
})

test('bytes the browser does not draw (a format it has no eye for) leave the file its card', async () => {
  const readThumb = vi.fn(async (file: { path: string }) => ({ uri: uri(file.path) }))
  render(wrap(<SentFiles files={[picture('a', 'scan.tiff')]} links={null} />, { readThumb }))
  const img = await waitFor(() => {
    const found = document.querySelector('img')
    expect(found).toBeTruthy()
    return found!
  })
  fireEvent.error(img)
  await waitFor(() =>
    expect(document.querySelector('.ui-file-card')?.textContent).toContain('scan.tiff'),
  )
  expect(screen.queryByRole('list', { name: 'Pictures' })).toBeNull()
})

test('a rewritten picture: the stamp changes, the preview is asked again and the new one is shown', async () => {
  let drawn = 'first'
  const readThumb = vi.fn(async () => ({ uri: uri(drawn) }))
  const files = [picture('a', 'preview.png')]
  const view = (stamp: number) =>
    wrap(<SentFiles files={files} links={null} />, { readThumb, picturesStamp: stamp })
  const { rerender } = render(view(1))
  await waitFor(() => expect(document.querySelector('img')?.getAttribute('src')).toBe(uri('first')))
  // The agent redraws the same file; nothing in the chat's record of it changes.
  drawn = 'second'
  rerender(view(1))
  expect(readThumb).toHaveBeenCalledTimes(1)
  rerender(view(2))
  await waitFor(() =>
    expect(document.querySelector('img')?.getAttribute('src')).toBe(uri('second')),
  )
  expect(readThumb).toHaveBeenCalledTimes(2)
})

test('a preview the host holds shows at once and is still asked again', async () => {
  const readThumb = vi.fn(async () => ({ uri: uri('new') }))
  render(
    wrap(<SentFiles files={[picture('a', 'preview.png')]} links={null} />, {
      readThumb,
      knownThumb: () => ({ uri: uri('held') }),
    }),
  )
  expect(document.querySelector('img')?.getAttribute('src')).toBe(uri('held'))
  await waitFor(() => expect(document.querySelector('img')?.getAttribute('src')).toBe(uri('new')))
})

test('a host without previews (the desktop window): the file itself is read; no place to open — a dialog', async () => {
  const made: string[] = []
  const revoke = vi.fn()
  vi.stubGlobal(
    'URL',
    Object.assign(URL, {
      createObjectURL: () => {
        made.push(`blob:${made.length}`)
        return made.at(-1)!
      },
      revokeObjectURL: revoke,
    }),
  )
  const readFile = vi.fn(async () => new Blob(['x'], { type: 'image/png' }))
  const { unmount } = render(
    wrap(<SentFiles files={[picture('a', 'chart.png')]} links={null} />, { readFile }),
  )
  await waitFor(() => expect(document.querySelector('img')?.getAttribute('src')).toBe('blob:0'))
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Open picture: chart.png' }))
  })
  const dialog = await screen.findByRole('dialog', { name: 'chart.png' })
  expect(dialog.querySelector('img')).toBeTruthy()
  expect(dialog.textContent).toContain('Download')
  unmount()
  expect(revoke).toHaveBeenCalledWith('blob:0')
})

// #1038: a tile never stays «busy» for good, and a preview that failed is asked again.
test('a preview that does not come in time gives its place to the file’s card', async () => {
  vi.useFakeTimers()
  try {
    const readThumb = vi.fn(() => new Promise<{ uri: string }>(() => undefined))
    render(wrap(<SentFiles files={[picture('a', 'slow.png')]} links={null} />, { readThumb }))
    expect(document.querySelector('.ui-picture__blank')).toBeTruthy()
    act(() => void vi.advanceTimersByTime(19_999))
    expect(document.querySelector('.ui-file-card')).toBeNull()
    act(() => void vi.advanceTimersByTime(1))
    expect(document.querySelector('.ui-file-card')?.textContent).toContain('slow.png')
    expect(document.querySelector('.ui-picture')).toBeNull()
  } finally {
    vi.useRealTimers()
  }
})

test('a preview that failed is asked again when the stamp changes, and the card becomes a tile', async () => {
  let online = false
  const readThumb = vi.fn(async () => {
    if (!online) throw new Error('the machine did not answer')
    return { uri: uri('back') }
  })
  const files = [picture('a', 'chart.png')]
  const view = (stamp: number) =>
    wrap(<SentFiles files={files} links={null} />, { readThumb, picturesStamp: stamp })
  const { rerender } = render(view(1))
  await waitFor(() => expect(document.querySelector('.ui-file-card')).toBeTruthy())
  online = true
  rerender(view(2))
  await waitFor(() => expect(document.querySelector('img')?.getAttribute('src')).toBe(uri('back')))
  expect(document.querySelector('.ui-file-card')).toBeNull()
  expect(readThumb).toHaveBeenCalledTimes(2)
})
