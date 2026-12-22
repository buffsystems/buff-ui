// @vitest-environment jsdom
// #1165: running text is the host's native Markdown view on Android and iOS alike — one layout
// measures and draws it. React Native's text measured an answer by one layout and drew it by
// another: on Android its last lines were cut. iOS's text view (#1153) is gone with it: one
// implementation for both platforms.
import { afterEach, expect, test } from 'vitest'
import { Platform } from 'react-native'
import { cleanup, render, screen } from '@testing-library/react'
import {
  ICON_NAMES,
  NativeProvider,
  Prose,
  type IconSet,
  type NativeHost,
} from '../src/native/index.ts'
import type { NativeMarkdownProps } from '../src/native/NativeMarkdown.tsx'
import { ProseAnchorsContext } from '../src/native/prose-anchors.tsx'
import { ProseFilesContext, SelectableText } from '../src/native/SelectableFlow.tsx'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet

/** The host's view, as a test sees it: it keeps what it was given. */
const drawn: NativeMarkdownProps[] = []
function FakeMarkdown(props: NativeMarkdownProps) {
  drawn.push(props)
  return <div data-testid="native-markdown">{props.markdown}</div>
}
afterEach(() => void drawn.splice(0))

const on = (os: 'ios' | 'android', run: () => void): void => {
  const was = Platform.OS
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true })
  try {
    run()
  } finally {
    Object.defineProperty(Platform, 'OS', { value: was, configurable: true })
  }
}

const wrap = (node: React.ReactNode, host: NativeHost = { markdownText: FakeMarkdown }) => (
  <NativeProvider icons={icons} locale="ru" host={host}>
    {node}
  </NativeProvider>
)

const ANSWER = [
  '**Что брать**',
  '',
  '1. `nx_list_parts` — что загружено.',
  '2. Через **`nx_invoke_read`**.',
  '',
  '```',
  'код',
  '```',
  '',
  'ПОСЛЕДНЯЯ СТРОКА.',
].join('\n')

for (const os of ['ios', 'android'] as const)
  test(`on ${os} each run of text is the host view; a code block stays the package's own`, () => {
    on(os, () => {
      render(wrap(<Prose markdown={ANSWER} math={false} />))
      const views = screen.getAllByTestId('native-markdown')
      expect(views.map((v) => v.textContent)).toEqual([
        '**Что брать**\n\n1. `nx_list_parts` — что загружено.\n2. Через **`nx_invoke_read`**.',
        'ПОСЛЕДНЯЯ СТРОКА.',
      ])
      expect(screen.getByText('код')).toBeTruthy()
      expect(screen.queryByTestId('prose-flow')).toBeNull()
      expect(drawn[0]!.selectable).toBe(true)
      expect(drawn[0]!.selectionMenuConfig).toEqual({
        copy: { label: 'Скопировать' },
        copyAsMarkdown: { label: 'Скопировать как Markdown' },
      })
    })
  })

test('a press goes to the web, a heading, a file or a mark — and nowhere else', () => {
  const went: string[] = []
  render(
    wrap(
      <ProseAnchorsContext.Provider value={{ at: () => {}, go: (a) => went.push(`anchor ${a}`) }}>
        <ProseFilesContext.Provider
          value={{
            fileOf: (n) => (n === 'a.ts' ? '/w/a.ts' : null),
            open: (p) => went.push(`file ${p}`),
          }}
        >
          <Prose
            markdown="`a.ts` [Картинка 1] [x](https://buff.systems)"
            math={false}
            marks={{ held: new Set([1]), onMark: (n) => went.push(`mark ${n}`) }}
          />
        </ProseFilesContext.Provider>
      </ProseAnchorsContext.Provider>,
      { markdownText: FakeMarkdown, openUrl: (u) => void went.push(`web ${u}`) },
    ),
  )
  expect(drawn[0]!.markdown).toBe(
    '[`a.ts`](buff-file:%2Fw%2Fa.ts) [Картинка 1](buff-mark:1) [x](https://buff.systems)',
  )
  for (const url of [
    'buff-file:%2Fw%2Fa.ts',
    'buff-mark:1',
    'https://buff.systems',
    '#%D0%B8%D1%82%D0%BE%D0%B3',
    'tel:123',
  ])
    drawn[0]!.onLinkPress({ url })
  expect(went).toEqual(['file /w/a.ts', 'mark 1', 'web https://buff.systems', 'anchor итог'])
})

test('a flow with a drawn formula, or no host view, is React Native text', () => {
  const svg = () => null
  render(wrap(<Prose markdown="где $a^2$ мало" />, { markdownText: FakeMarkdown, svg }))
  expect(screen.queryByTestId('native-markdown')).toBeNull()
  expect(screen.getByTestId('prose-flow')).toBeTruthy()
  cleanup()
  render(wrap(<Prose markdown="Просто текст" />, {}))
  expect(screen.queryByTestId('native-markdown')).toBeNull()
  expect(screen.getByTestId('prose-flow').textContent).toContain('Просто текст')
})

test('the bubble is the host view too: words as typed in its colour, an address a link', () => {
  render(wrap(<SelectableText text={'**не жирный**\nсм. https://buff.systems'} color="#123456" />))
  expect(drawn[0]!.markdown).toBe(
    '\\*\\*не жирный\\*\\*\\\nсм. [https://buff.systems](https://buff.systems)',
  )
  expect(drawn[0]!.markdownStyle.paragraph.color).toBe('#123456')
  expect(drawn[0]!.markdownStyle.link.color).toBe('#123456')
})
