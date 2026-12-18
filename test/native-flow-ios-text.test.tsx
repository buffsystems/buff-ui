// @vitest-environment jsdom
// #1153: on iOS a selectable text is the platform's text view the host gives (react-native-uitextview
// in the app), sized as text. It used to be a read-only text field (#947), sized by its own rules:
// the person's bubble with a code block grew far past its words and hid the agent's work (#1153),
// an answer spilled over the next message (#1027, #1023). No text field is drawn any more.
import { afterEach, expect, test } from 'vitest'
import { Platform, Text as RNText, type TextProps } from 'react-native'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import {
  ICON_NAMES,
  NativeProvider,
  Prose,
  type IconSet,
  type NativeHost,
} from '../src/native/index.ts'
import { SelectableText } from '../src/native/SelectableFlow.tsx'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet

const onIos = (run: () => void): void => {
  const was = Platform.OS
  Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true })
  try {
    run()
  } finally {
    Object.defineProperty(Platform, 'OS', { value: was, configurable: true })
  }
}

/** The host's text view, as a test sees it: a text that names itself and says if it is the root. */
function FakeTextView({ uiTextView, ...props }: TextProps & { uiTextView?: boolean }) {
  return <RNText {...props} testID={uiTextView ? 'native-root' : 'native-piece'} />
}

const host: NativeHost = { selectableText: FakeTextView }

/**
 * The text view takes text only as its own pieces: a bare string inside it (one a fragment holds)
 * stops the app on iOS. Every letter in a native root sits in a native piece.
 */
function bareText(root: HTMLElement): string[] {
  const bare: string[] = []
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode())
    if (node.textContent?.trim() && !node.parentElement?.closest('[data-testid="native-piece"]'))
      bare.push(node.textContent)
  return bare
}

const prose = (markdown: string, streaming = false, withHost = true) => (
  <NativeProvider icons={icons} locale="ru" host={withHost ? host : {}}>
    <Prose markdown={markdown} streaming={streaming} math={false} />
  </NativeProvider>
)

const MESSAGE = [
  'Сделай шаблон:',
  '- В промпт модели передается исходник',
  '- В промпт пишется задача:',
  '',
  '```',
  'Перенеси из оригинальной аналитики аналитику в шаблон заполнения, сохранив все детали',
  '```',
  '',
  '- Шаблон должен быть моно-файлом, см. https://buff.systems',
  '',
  'Но сначала выполни в терминале **пять** команд.',
].join('\n')

test('a whole text on iOS is the host text view, every piece of it the host text too; no field', () => {
  onIos(() => {
    render(prose(MESSAGE))
    expect(screen.queryByRole('textbox')).toBeNull()
    const roots = screen.getAllByTestId('native-root')
    expect(roots.length).toBe(2) // the words before the code block and after it
    expect(roots[1]!.textContent).toContain('Но сначала выполни в терминале пять команд.')
    for (const root of roots) expect(bareText(root)).toEqual([])
  })
})

test('a link inside the native text is pressed as a link', () => {
  onIos(() => {
    const opened: string[] = []
    render(
      <NativeProvider
        icons={icons}
        locale="ru"
        host={{ ...host, openUrl: (u) => void opened.push(u) }}
      >
        <Prose markdown={MESSAGE} math={false} />
      </NativeProvider>,
    )
    fireEvent.click(screen.getByText('https://buff.systems'))
    expect(opened).toEqual(['https://buff.systems'])
  })
})

test('a text being written, or one with no host text view, is React Native text', () => {
  onIos(() => {
    const view = render(prose('Первая строка', true))
    expect(screen.queryByTestId('native-root')).toBeNull()
    expect(screen.getByTestId('prose-flow').textContent).toContain('Первая строка')
    view.rerender(prose('Первая строка\n\nВторая строка', false, false))
    expect(screen.queryByTestId('native-root')).toBeNull()
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(screen.getByTestId('prose-flow').textContent).toContain('Вторая строка')
  })
})

test('Android never takes the host text view: its own text selects any part', () => {
  render(prose(MESSAGE))
  expect(screen.queryByTestId('native-root')).toBeNull()
  expect(screen.getAllByTestId('prose-flow').length).toBe(2)
})

test('the plain text of a bubble is the host text view on iOS, its address a press', () => {
  onIos(() => {
    const opened: string[] = []
    render(
      <NativeProvider
        icons={icons}
        locale="ru"
        host={{ ...host, openUrl: (u) => void opened.push(u) }}
      >
        <SelectableText text="см. https://buff.systems и дальше" color="#000" />
      </NativeProvider>,
    )
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(screen.getByTestId('native-root').textContent).toBe('см. https://buff.systems и дальше')
    expect(bareText(screen.getByTestId('native-root'))).toEqual([])
    fireEvent.click(screen.getByText('https://buff.systems'))
    expect(opened).toEqual(['https://buff.systems'])
  })
})
