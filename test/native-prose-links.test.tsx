// @vitest-environment jsdom
// Links in an answer on the phone (#972, R2-35, CH-10): a web address opens, a file's name opens
// the file where the screen knows its files, code that is not a file stays code; a code block
// is copied by its own button.
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import {
  ICON_NAMES,
  NativeProvider,
  Prose,
  ProseFilesContext,
  type IconSet,
  type NativeHost,
} from '../src/native/index.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet

const wrap = (node: React.ReactNode, host: NativeHost = {}) => (
  <NativeProvider icons={icons} locale="ru" host={host}>
    {node}
  </NativeProvider>
)

test('a named link and a bare address open through the host', () => {
  const openUrl = vi.fn()
  render(
    wrap(<Prose markdown="См. [сайт](https://buff.systems/x) и https://example.com." />, {
      openUrl,
    }),
  )
  fireEvent.click(screen.getByRole('link', { name: 'сайт' }))
  fireEvent.click(screen.getByRole('link', { name: 'https://example.com' }))
  expect(openUrl.mock.calls.map((c) => c[0])).toEqual([
    'https://buff.systems/x',
    'https://example.com',
  ])
})

test('inline code that names one of the chat’s files opens it; other code is only code', () => {
  const open = vi.fn()
  const files = {
    fileOf: (code: string) => (code === 'report.md' ? '/home/u/report.md' : null),
    open,
  }
  render(
    wrap(
      <ProseFilesContext.Provider value={files}>
        <Prose markdown="Готово: `report.md`, собрано через `react-dom/client`." />
      </ProseFilesContext.Provider>,
    ),
  )
  fireEvent.click(screen.getByRole('link', { name: 'report.md' }))
  expect(open).toHaveBeenCalledWith('/home/u/report.md')
  expect(screen.getByText('react-dom/client')).toBeTruthy()
  expect(screen.queryByRole('link', { name: 'react-dom/client' })).toBeNull()
})

test('without a screen that knows the files no code is a link', () => {
  render(wrap(<Prose markdown="Файл `report.md`." />))
  expect(screen.queryByRole('link')).toBeNull()
})

test('a code block is copied by its button when the host can copy; without it there is no button', () => {
  const copy = vi.fn()
  const markdown = '```ts\nconst a = 1\n```'
  const { rerender } = render(wrap(<Prose markdown={markdown} />, { copy }))
  fireEvent.click(screen.getByRole('button', { name: 'Скопировать код' }))
  expect(copy).toHaveBeenCalledWith('const a = 1')
  expect(screen.getByRole('button', { name: 'Скопировано' })).toBeTruthy()
  rerender(wrap(<Prose markdown={markdown} />))
  expect(screen.queryByRole('button', { name: 'Скопировать код' })).toBeNull()
})

// #1001: a document's table of contents links to its own headings — the press scrolls there.
test('a link to a heading of the same document goes to it, by the heading’s anchor', async () => {
  const { ProseAnchorsContext, headingSlug } = await import('../src/native/index.ts')
  const go = vi.fn()
  const at = vi.fn()
  render(
    wrap(
      <ProseAnchorsContext.Provider value={{ at, go }}>
        <Prose
          markdown={[
            '- [0. Резюме для основателя](#0-резюме-для-основателя)',
            '- [2. Рынок](#2-рынок-и-конкуренты-где-действительно-есть-белое-пятно)',
            '',
            '## 0. Резюме для основателя',
            'Текст.',
            '## 2. Рынок и конкуренты: где действительно есть белое пятно',
            'Ещё.',
          ].join('\n')}
        />
      </ProseAnchorsContext.Provider>,
    ),
  )
  fireEvent.click(screen.getByRole('link', { name: '2. Рынок' }))
  expect(go).toHaveBeenCalledWith('2-рынок-и-конкуренты-где-действительно-есть-белое-пятно')
  expect(document.body.textContent).not.toContain('](#')
  expect(headingSlug('3. Совет директоров: десять характеров, два раунда')).toBe(
    '3-совет-директоров-десять-характеров-два-раунда',
  )
})
