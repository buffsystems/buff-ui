// @vitest-environment jsdom
// #1047, #1048 in the web and the window's simple layout: an answer's pictures are drawn — a file
// as the app read it, a web picture by its https address — and a path is a link only to a file
// that is there; a path to no file is plain text.
import { afterEach, beforeAll, expect, test, vi } from 'vitest'
import { cleanup, render, waitFor } from '@testing-library/react'
import { LocaleProvider, Markdown } from '../src/react/index.ts'

afterEach(cleanup)
beforeAll(() => {
  URL.createObjectURL = vi.fn(() => 'blob:picture')
  URL.revokeObjectURL = vi.fn()
})

const href = (path: string): string | null => `/files/${path}`
const there = async (paths: string[]) => new Set(paths.filter((p) => p !== 'nope/missing.md'))
const show = (source: string, more: Partial<Parameters<typeof Markdown>[0]> = {}) =>
  render(
    <LocaleProvider locale="ru">
      <Markdown source={source} pathHref={href} pathExists={there} {...more} />
    </LocaleProvider>,
  )

test('a path is a link once its file is known to be there; a path to no file stays text', async () => {
  const { container } = show(
    '[приложение](appendices/inv.md), `config.yaml` и [нет](nope/missing.md)',
  )
  await waitFor(() => expect(container.querySelectorAll('a.ui-path')).toHaveLength(2))
  const linked = [...container.querySelectorAll<HTMLElement>('a.ui-path')].map(
    (a) => a.dataset.mdPath,
  )
  expect(linked).toEqual(['appendices/inv.md', 'config.yaml'])
  expect(container.textContent).toContain('nope/missing.md')
})

test('a picture of a file is drawn from what was read; a web picture by its address', async () => {
  const read = vi.fn(async () => new Blob(['x'], { type: 'image/png' }))
  const { container } = show('![AS-IS](d/a.png)\n\n![web](https://example.com/p.png)', {
    readImage: read,
  })
  await waitFor(() =>
    expect(container.querySelector('img[data-md-image="d/a.png"]')).not.toBeNull(),
  )
  expect(read).toHaveBeenCalledWith('d/a.png')
  expect(container.querySelector('img[data-md-image="d/a.png"]')?.getAttribute('src')).toBe(
    'blob:picture',
  )
  expect(
    container.querySelector('img[src="https://example.com/p.png"]')?.getAttribute('referrerpolicy'),
  ).toBe('no-referrer')
})

test('a picture that cannot be read is its path, not a broken image', async () => {
  const { container } = show('![Схема](d/none.svg)', {
    readImage: async () => Promise.reject(new Error('no')),
  })
  await waitFor(() => expect(container.querySelector('.ui-md-picture--wait')).toBeNull())
  expect(container.querySelector('img')).toBeNull()
  expect(container.textContent).toContain('d/none.svg')
})

test('without a reader pictures stay what they were: their path or address', () => {
  const { container } = render(
    <LocaleProvider locale="ru">
      <Markdown source={'![a](d/a.png)'} />
    </LocaleProvider>,
  )
  expect(container.querySelector('img')).toBeNull()
  expect(container.textContent).toContain('d/a.png')
})
