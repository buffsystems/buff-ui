// @vitest-environment jsdom
// #1047, #1048 on the phone: a picture of the Markdown is drawn — a file of the machine read by the
// screen (an SVG by the host's SVG component), a web picture by its address; a link to a file opens
// it only where the file is — a missing one is plain text, no press to say «no such file».
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'
import { NativeProvider, Prose, ProseFilesContext, type ProseFiles } from '../src/native/index.ts'
import { storyIcons } from '../stories/mobile/icons.ts'

afterEach(cleanup)

function Svg({ xml, width, height }: { xml: string; width: number; height: number }) {
  return <i data-svg={xml.slice(0, 4)} data-w={Math.round(width)} data-h={Math.round(height)} />
}

const SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="60"><rect width="160" height="60"/></svg>'

function show(markdown: string, opened: string[] = []) {
  const files: ProseFiles = {
    fileOf: (text) =>
      text === 'appendices/inv.md' || text === 'config.yaml' ? `/p/${text}` : null,
    open: (path) => opened.push(path),
    picture: (src) =>
      src === 'd/a.png'
        ? { uri: 'data:image/png;base64,AAAA' }
        : src === 'd/b.svg'
          ? { svg: SVG }
          : null,
  }
  return render(
    <NativeProvider icons={storyIcons} host={{ svg: Svg }}>
      <ProseFilesContext.Provider value={files}>
        <Prose markdown={markdown} />
      </ProseFilesContext.Provider>
    </NativeProvider>,
  )
}

test('a picture of the machine is drawn from what the screen read', () => {
  const { container } = show('![AS-IS](d/a.png)')
  expect(container.querySelector('img')?.getAttribute('src')).toBe('data:image/png;base64,AAAA')
})

test('an SVG picture is drawn by the host’s SVG component at its own proportions', () => {
  const { container } = show('![TO-BE](d/b.svg)')
  const svg = container.querySelector('[data-svg]')
  expect(svg?.getAttribute('data-svg')).toBe('<svg')
  expect(Number(svg?.getAttribute('data-w')) / Number(svg?.getAttribute('data-h'))).toBeCloseTo(
    160 / 60,
    1,
  )
})

test('a web picture is shown by its https address', () => {
  const { container } = show('![web](https://example.com/p.png)')
  expect(container.querySelector('img')?.getAttribute('src')).toBe('https://example.com/p.png')
})

test('a picture that is not there is its name, no broken image', () => {
  const { container } = show('![Схема](d/none.svg)')
  expect(container.querySelector('img, [data-svg]')).toBeNull()
  expect(screen.getByText('Схема')).toBeTruthy()
})

test('a picture is a preview: pressed, it opens its file; one without a preview — by its name', () => {
  const opened: string[] = []
  const files: ProseFiles = {
    fileOf: () => null,
    open: () => undefined,
    picture: (src) => (src === 'd/a.png' ? { uri: 'data:image/png;base64,AAAA' } : null),
    openPicture: (src) => opened.push(src),
  }
  render(
    <NativeProvider icons={storyIcons}>
      <ProseFilesContext.Provider value={files}>
        <Prose markdown={'![AS-IS](d/a.png)\n\n![Heavy](d/b.png)\n\n![web](https://e.com/p.png)'} />
      </ProseFilesContext.Provider>
    </NativeProvider>,
  )
  fireEvent.click(screen.getAllByLabelText('AS-IS')[0]!)
  fireEvent.click(screen.getByText('Heavy'))
  fireEvent.click(screen.getByLabelText('web'))
  expect(opened).toEqual(['d/a.png', 'd/b.png'])
})

test('a link to a file there opens it; to one that is not, it is plain text', () => {
  const opened: string[] = []
  show('[приложение](appendices/inv.md) и [нет](nope/x.md)', opened)
  fireEvent.click(screen.getByText('приложение'))
  expect(opened).toEqual(['/p/appendices/inv.md'])
  expect(screen.queryByRole('link', { name: 'нет' })).toBeNull()
  expect(screen.getByTestId('prose-flow').textContent).toBe('приложение и нет')
})

test('a document shown on its own reads the names in it from its own folder', async () => {
  const { besideFiles } = await import('../src/native/index.ts')
  const asked: string[] = []
  const files: ProseFiles = {
    fileOf: (text) => (asked.push(text), text),
    open: () => undefined,
    picture: (src, near) => (asked.push(`pic:${src}:${near}`), null),
    openPicture: (src) => asked.push(`open:${src}`),
  }
  const beside = besideFiles(files, 'litellm-adr/ADR-001.md')
  beside.fileOf('config.yaml')
  beside.fileOf('../README.md')
  beside.fileOf('/abs/x.md')
  beside.picture?.('diagrams/a.svg', false)
  beside.openPicture?.('a.png')
  expect(asked).toEqual([
    'litellm-adr/config.yaml',
    'README.md',
    '/abs/x.md',
    'pic:litellm-adr/diagrams/a.svg:false',
    'open:litellm-adr/a.png',
  ])
})
