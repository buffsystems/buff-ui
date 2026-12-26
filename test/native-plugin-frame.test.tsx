// @vitest-environment jsdom
// Chat plugins on the phone (#595, #983): a block a plugin draws is handed to the app's web view
// as a page that can reach nothing; the same protocol as on the web drives it.
import { afterEach, expect, test, vi } from 'vitest'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import {
  ICON_NAMES,
  NativePluginsProvider,
  NativeProvider,
  NativePluginFrame,
  Prose,
  type IconSet,
  type NativePluginFrameViewProps,
  type NativePluginsHost,
} from '../src/native/index.ts'
import { OwnChange } from '../src/native/follow-end.ts'
import { parseMarkdown } from '../src/shared/markdown.ts'
import { PLUGIN_METHOD } from '../src/shared/plugin-frame/index.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const charts = { id: 'charts', version: 'v1', name: 'Charts' }
// A code block is highlighted token by token: its text is read off the page as a whole.
const shown = () => document.body.textContent ?? ''

/** The app's web view, as a stand-in the test can speak through. */
function rig(over: Partial<NativePluginsHost> = {}) {
  const frames: NativePluginFrameViewProps[] = []
  const posted: { method?: string; params?: Record<string, unknown>; id?: number }[] = []
  const Frame = (props: NativePluginFrameViewProps) => {
    frames[0] = props
    props.bind((json) => void posted.push(JSON.parse(json)))
    return <div data-testid="plugin-frame" data-height={props.height} title={props.title} />
  }
  const host: NativePluginsHost = {
    blocks: { chart: charts },
    view: vi.fn(async () => '<div id="app"></div>'),
    sendMessage: vi.fn(),
    setContext: vi.fn(),
    Frame,
    ...over,
  }
  const show = (markdown: string, streaming = false, plugins: NativePluginsHost | null = host) => (
    <NativeProvider icons={icons} locale="en">
      <NativePluginsProvider host={plugins}>
        <Prose markdown={markdown} streaming={streaming} textKey="msg_1" />
      </NativePluginsProvider>
    </NativeProvider>
  )
  const say = (method: string, params: unknown = {}, id?: number) =>
    act(() => frames[0]!.onMessage(JSON.stringify({ jsonrpc: '2.0', method, params, id })))
  return { host, show, frames, posted, say }
}

test('the parser tells a fence the answer has not closed yet', () => {
  expect(parseMarkdown('```chart\n{"a":1}\n```')).toEqual([
    { kind: 'code', language: 'chart', code: '{"a":1}' },
  ])
  expect(parseMarkdown('```chart\n{"a":')).toEqual([
    { kind: 'code', language: 'chart', code: '{"a":', open: true },
  ])
})

test("a plugin's block goes to the app's web view as a no-network page; other blocks stay code", async () => {
  const r = rig()
  render(r.show('Sales:\n\n```chart\n{"a":1}\n```\n\n```js\nlet a\n```'))
  await screen.findByTestId('plugin-frame')
  const frame = r.frames[0]!
  expect(frame.title).toBe('Charts')
  expect(frame.html).toContain('<div id="app"></div>')
  expect(frame.html).toContain("default-src 'none'")
  expect(frame.html).toContain('--chart-1:')
  expect(r.host.view).toHaveBeenCalledWith(charts)
  expect(shown()).toContain('let a')
  expect(shown()).not.toContain('{"a":1}')
})

test('without plugins, or for a block nobody draws, the answer is code as before', () => {
  const r = rig()
  render(r.show('```chart\n{"a":1}\n```', false, null))
  expect(screen.queryByTestId('plugin-frame')).toBeNull()
  expect(shown()).toContain('{"a":1}')
})

test('the plugin is told the theme and the block, then the block as the answer grows', async () => {
  const r = rig()
  const view = render(r.show('```chart\n{"a":', true))
  await screen.findByTestId('plugin-frame')
  r.say(PLUGIN_METHOD.initialize, {}, 1)
  expect(r.posted.at(-1)).toMatchObject({
    id: 1,
    result: { hostContext: { theme: 'light', locale: 'en' } },
  })
  r.say(PLUGIN_METHOD.initialized)
  expect(r.posted.at(-1)).toMatchObject({
    method: PLUGIN_METHOD.block,
    params: { name: 'chart', text: '{"a":', complete: false },
  })
  view.rerender(r.show('```chart\n{"a":1}\n```', true))
  await waitFor(() =>
    expect(r.posted.at(-1)?.params).toMatchObject({ text: '{"a":1}', complete: true }),
  )
})

test('the frame takes the height the plugin reports', async () => {
  const r = rig()
  render(r.show('```chart\n{"a":1}\n```'))
  await screen.findByTestId('plugin-frame')
  r.say(PLUGIN_METHOD.size, { height: 240 })
  expect(screen.getByTestId('plugin-frame').getAttribute('data-height')).toBe('240')
})

test('a drawn frame that changes its height tells the chat it is the person’s own doing', async () => {
  const own = vi.fn()
  const r = rig()
  render(<OwnChange.Provider value={own}>{r.show('```chart\n{"a":1}\n```')}</OwnChange.Provider>)
  await screen.findByTestId('plugin-frame')
  // Before the plugin has drawn, a height is the page loading — the chat follows it as content.
  r.say(PLUGIN_METHOD.size, { height: 120 })
  expect(own).not.toHaveBeenCalled()
  r.say(PLUGIN_METHOD.rendered, { height: 240 })
  // A table opened under the chart: nothing new arrived, the chat must not say «new below».
  r.say(PLUGIN_METHOD.size, { height: 420 })
  expect(own).toHaveBeenCalledTimes(1)
  expect(screen.getByTestId('plugin-frame').getAttribute('data-height')).toBe('420')
})

test('a tap in the plugin sends a message into the chat; its state goes to the machine quietly', async () => {
  const r = rig()
  render(r.show('```chart\n{"a":1}\n```'))
  await screen.findByTestId('plugin-frame')
  r.say(PLUGIN_METHOD.message, { content: { type: 'text', text: 'Break down March' } }, 1)
  await waitFor(() => expect(r.host.sendMessage).toHaveBeenCalledWith('Break down March', charts))
  r.say(PLUGIN_METHOD.context, { content: [{ type: 'text', text: 'Year: 2025' }] }, 2)
  await waitFor(() =>
    expect(r.host.setContext).toHaveBeenCalledWith('msg_1:0', 'Year: 2025', charts),
  )
})

test('a plugin that fails, or whose view does not load, gives way to the code with a note', async () => {
  const r = rig()
  const first = render(r.show('```chart\n{"a":1}\n```'))
  await screen.findByTestId('plugin-frame')
  r.say(PLUGIN_METHOD.error, { message: 'Unexpected token' })
  // Built again once: a late error may be of a text gone by.
  await screen.findByTestId('plugin-frame')
  r.say(PLUGIN_METHOD.error, { message: 'Unexpected token' })
  expect(screen.queryByTestId('plugin-frame')).toBeNull()
  expect(shown()).toContain('{"a":1}')
  expect(screen.getByText(/Charts/)).toBeTruthy()
  first.unmount()
  const broken = rig({ view: () => Promise.reject(new Error('offline')) })
  render(broken.show('```chart\n{"a":1}\n```'))
  await waitFor(() => expect(shown()).toContain('{"a":1}'))
})

test('a plugin that failed on a text gets the next text in a frame again (prod 0.28 check)', async () => {
  const r = rig()
  const view = render(r.show('```chart\n{"a":', false))
  await screen.findByTestId('plugin-frame')
  r.say(PLUGIN_METHOD.error, { message: 'Invalid or unexpected token' })
  await screen.findByTestId('plugin-frame')
  r.say(PLUGIN_METHOD.error, { message: 'Invalid or unexpected token' })
  expect(screen.queryByTestId('plugin-frame')).toBeNull()
  view.rerender(r.show('```chart\n{"a":1}\n```'))
  expect(await screen.findByTestId('plugin-frame')).toBeTruthy()
})

test('a late error — the text already went on — builds the frame again (prod 0.28 check)', async () => {
  const r = rig()
  const view = render(r.show('```chart\n{"a":', false))
  await screen.findByTestId('plugin-frame')
  view.rerender(r.show('```chart\n{"a":1}\n```'))
  r.say(PLUGIN_METHOD.error, { message: 'Unexpected end of input' })
  expect(await screen.findByTestId('plugin-frame')).toBeTruthy()
})

test('a tall visual is shown whole; only an extreme one scrolls inside its frame (#1271)', async () => {
  const r = rig()
  render(r.show('```chart\n{"a":1}\n```'))
  await screen.findByTestId('plugin-frame')
  r.say(PLUGIN_METHOD.rendered, { height: 905 })
  expect(r.frames[0]).toMatchObject({ height: 905, scrolls: false })
  r.say(PLUGIN_METHOD.size, { height: 9000 })
  expect(r.frames[0]).toMatchObject({ height: 2400, scrolls: true })
})

test('until something is seen the place says it is being prepared, then that it is written (#1271)', async () => {
  const r = rig()
  const view = render(r.show('```chart\n{"a":', true))
  expect(screen.getByText('Preparing the visual…')).toBeTruthy()
  await screen.findByTestId('plugin-frame')
  // An empty page, or only the styles so far: still nothing to look at.
  r.say(PLUGIN_METHOD.size, { height: 1 })
  expect(screen.getByText('Preparing the visual…')).toBeTruthy()
  r.say(PLUGIN_METHOD.size, { height: 120 })
  expect(screen.queryByText('Preparing the visual…')).toBeNull()
  expect(screen.getByText('Still writing the visual…')).toBeTruthy()
  view.rerender(r.show('```chart\n{"a":1}\n```'))
  r.say(PLUGIN_METHOD.rendered, { height: 240 })
  expect(screen.queryByText('Still writing the visual…')).toBeNull()
})

test('the model is told why its block failed, not that a view did not load (#1271)', async () => {
  const setFailure = vi.fn()
  const r = rig({ setFailure })
  render(r.show('```chart\n{"a":1}\n```'))
  await screen.findByTestId('plugin-frame')
  r.say(PLUGIN_METHOD.error, { message: 'x is null' })
  expect(setFailure).not.toHaveBeenCalled()
  await screen.findByTestId('plugin-frame')
  r.say(PLUGIN_METHOD.error, { message: 'x is null' })
  expect(setFailure.mock.calls).toEqual([['msg_1:0', 'x is null', charts]])
  cleanup()
  const offline = rig({ setFailure, view: () => Promise.reject(new Error('offline')) })
  render(offline.show('```chart\n{"a":1}\n```'))
  await waitFor(() => expect(shown()).toContain('{"a":1}'))
  expect(setFailure).toHaveBeenCalledTimes(1)
})

test('a script that failed before the block was finished is told once it is finished (#1278)', async () => {
  const setFailure = vi.fn()
  const r = rig({ setFailure })
  const view = render(r.show('```chart\n{"a":1}', true))
  await screen.findByTestId('plugin-frame')
  r.say(PLUGIN_METHOD.error, { message: 'x is null' })
  await screen.findByTestId('plugin-frame')
  r.say(PLUGIN_METHOD.error, { message: 'x is null' })
  expect(setFailure).not.toHaveBeenCalled()
  view.rerender(r.show('```chart\n{"a":1}\n```'))
  expect(setFailure.mock.calls).toEqual([['msg_1:0', 'x is null', charts]])
})

test('the model is told even when the app takes the failed frame away at once (#1278)', async () => {
  const setFailure = vi.fn()
  const r = rig({ setFailure })
  const block = { name: 'chart', text: '{"a":1}', complete: true }
  function App() {
    const [failed, setFailed] = useState('')
    if (failed) return <p>{failed}</p>
    return (
      <NativePluginFrame
        plugin={charts}
        host={r.host}
        block={block}
        frameKey="msg_1:0"
        onFailure={setFailed}
      />
    )
  }
  render(
    <NativeProvider icons={icons} locale="en">
      <App />
    </NativeProvider>,
  )
  await screen.findByTestId('plugin-frame')
  r.say(PLUGIN_METHOD.error, { message: 'x is null' })
  await screen.findByTestId('plugin-frame')
  r.say(PLUGIN_METHOD.error, { message: 'x is null' })
  expect(shown()).toContain('x is null')
  expect(setFailure.mock.calls).toEqual([['msg_1:0', 'x is null', charts]])
})
