// @vitest-environment jsdom
// Chat plugins in an answer (#595, #980): a block a plugin draws becomes a frame that cannot
// reach the app; the frame survives the next chunk of a streamed answer; a failed plugin gives
// way to the code.
import { act, cleanup, render, waitFor } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

afterEach(cleanup)
import { useState } from 'react'
import {
  ChatPluginsProvider,
  Markdown,
  PluginFrame,
  type ChatPluginsHost,
} from '../src/react/index.ts'
import { PLUGIN_METHOD, SHELL_READY } from '../src/shared/plugin-frame/index.ts'
import { OWN_CHANGE_EVENT } from '../src/react/own-change.ts'

const charts = { id: 'charts', version: 'v1', name: 'Charts' }

function rig(over: Partial<ChatPluginsHost> = {}) {
  const host: ChatPluginsHost = {
    blocks: { chart: charts },
    view: vi.fn(async () => '<div id="app"></div>'),
    locale: 'en',
    sendMessage: vi.fn(),
    setContext: vi.fn(),
    ...over,
  }
  const show = (source: string, streaming = false, plugins: ChatPluginsHost | null = host) => (
    <ChatPluginsProvider host={plugins}>
      <Markdown source={source} streaming={streaming} textKey="msg_1" />
    </ChatPluginsProvider>
  )
  return { host, show }
}

const frameOf = (container: HTMLElement) =>
  waitFor(() => {
    const frame = container.querySelector<HTMLIFrameElement>('iframe.ui-plugin__frame')
    expect(frame).not.toBeNull()
    return frame!
  })

/** What the plugin's page would say to the app. */
const say = (frame: HTMLIFrameElement, method: string, params: unknown = {}, id?: number) =>
  act(() => {
    window.dispatchEvent(
      new MessageEvent('message', {
        source: frame.contentWindow,
        data: { jsonrpc: '2.0', method, params, ...(id === undefined ? {} : { id }) },
      }),
    )
  })

test("a plugin's block is a sandboxed frame with the plugin's view; other blocks stay code", async () => {
  const { host, show } = rig()
  const { container } = render(show('Sales:\n\n```chart\n{"a":1}\n```\n\n```js\nlet a\n```'))
  const frame = await frameOf(container)
  expect(frame.getAttribute('sandbox')).toBe('allow-scripts')
  expect(frame.getAttribute('referrerpolicy')).toBe('no-referrer')
  expect(frame.title).toBe('Charts')
  expect(frame.srcdoc).toContain('<div id="app"></div>')
  expect(frame.srcdoc).toContain("default-src 'none'")
  expect(host.view).toHaveBeenCalledWith(charts)
  expect(container.querySelectorAll('.ui-codeblock')).toHaveLength(1)
  expect(container.textContent).not.toContain('{"a":1}')
})

test("an app whose policy forbids inline scripts opens the frame at an address and hands it the plugin's page", async () => {
  const { show } = rig({ frameUrl: '/plugin-frame.html' })
  const { container } = render(show('```chart\n{"a":1}\n```'))
  const frame = await frameOf(container)
  expect(frame.getAttribute('src')).toBe('/plugin-frame.html')
  expect(frame.hasAttribute('srcdoc')).toBe(false)
  expect(frame.getAttribute('sandbox')).toBe('allow-scripts')
  const posted: { page?: string }[] = []
  frame.contentWindow!.postMessage = ((message: never) => void posted.push(message)) as never
  const ready = (source: MessageEventSource | null) =>
    act(() => {
      window.dispatchEvent(new MessageEvent('message', { source, data: { type: SHELL_READY } }))
    })
  ready(window)
  expect(posted).toEqual([])
  ready(frame.contentWindow)
  expect(posted).toHaveLength(1)
  expect(posted[0]!.page).toContain('<div id="app"></div>')
})

test('without plugins, or for a block nobody draws, the answer is code as before', () => {
  const { show } = rig()
  const none = render(show('```chart\n{"a":1}\n```', false, null))
  expect(none.container.querySelector('iframe')).toBeNull()
  expect(none.container.querySelector('.ui-codeblock')).not.toBeNull()
  const other = render(show('```map\nx\n```'))
  expect(other.container.querySelector('iframe')).toBeNull()
})

test('the frame takes the height the plugin reports, up to a ceiling', async () => {
  const { show } = rig()
  const { container } = render(show('```chart\n{"a":1}\n```'))
  const frame = await frameOf(container)
  say(frame, PLUGIN_METHOD.size, { height: 312 })
  expect(frame.style.height).toBe('312px')
  // A tall visual is shown whole, the chat scrolls past it (#1271).
  say(frame, PLUGIN_METHOD.size, { height: 905 })
  expect(frame.style.height).toBe('905px')
  say(frame, PLUGIN_METHOD.size, { height: 5000 })
  expect(frame.style.height).toBe('2400px')
})

test('a drawn frame that changes its height says it is the person’s own doing — the page sees no click inside it', async () => {
  const { show } = rig()
  const { container } = render(show('```chart\n{"a":1}\n```'))
  const frame = await frameOf(container)
  let own = 0
  container.addEventListener(OWN_CHANGE_EVENT, () => own++)
  // Before the plugin has drawn, a height is the page loading: growth like any other.
  say(frame, PLUGIN_METHOD.size, { height: 120 })
  expect(own).toBe(0)
  say(frame, PLUGIN_METHOD.rendered, { height: 240 })
  say(frame, PLUGIN_METHOD.size, { height: 420 })
  expect(own).toBe(1)
  expect(frame.style.height).toBe('420px')
})

test('a streamed answer keeps the same frame and tells the plugin when the block is whole', async () => {
  const { show } = rig()
  const view = render(show('```chart\n{"a":', true))
  const frame = await frameOf(view.container)
  const posted: { method?: string; params?: unknown }[] = []
  frame.contentWindow!.postMessage = ((message: never) => void posted.push(message)) as never
  say(frame, PLUGIN_METHOD.initialized)
  expect(posted.at(-1)).toMatchObject({
    method: PLUGIN_METHOD.block,
    params: { name: 'chart', text: '{"a":', complete: false },
  })
  view.rerender(show('```chart\n{"a":1}\n```\n\nDone.', true))
  expect(await frameOf(view.container)).toBe(frame)
  expect(posted.at(-1)).toMatchObject({ params: { text: '{"a":1}', complete: true } })
  expect(view.container.textContent).toContain('Done.')
})

test('an open block becomes whole when the answer ends, even without a closing fence', async () => {
  const { show } = rig()
  const view = render(show('```chart\n{"a":1}', true))
  const frame = await frameOf(view.container)
  const posted: { params?: unknown }[] = []
  frame.contentWindow!.postMessage = ((message: never) => void posted.push(message)) as never
  say(frame, PLUGIN_METHOD.initialized)
  view.rerender(show('```chart\n{"a":1}', false))
  expect(posted.at(-1)).toMatchObject({ params: { text: '{"a":1}', complete: true } })
})

test("a click in the plugin sends a message into the chat in the person's name", async () => {
  const { host, show } = rig()
  const { container } = render(show('```chart\n{"a":1}\n```'))
  const frame = await frameOf(container)
  // jsdom lays nothing out: give the frame a place on screen.
  frame.getBoundingClientRect = () => ({ top: 10, bottom: 200, width: 300 }) as DOMRect
  say(frame, PLUGIN_METHOD.message, { content: { type: 'text', text: 'Break down March' } }, 1)
  await waitFor(() => expect(host.sendMessage).toHaveBeenCalledWith('Break down March', charts))
  say(frame, PLUGIN_METHOD.context, { content: [{ type: 'text', text: 'Year: 2025' }] }, 2)
  await waitFor(() => expect(host.setContext).toHaveBeenCalledWith('msg_1:0', 'Year: 2025', charts))
})

test('a message from another window is not the plugin speaking', async () => {
  const { host, show } = rig()
  const { container } = render(show('```chart\n{"a":1}\n```'))
  const frame = await frameOf(container)
  frame.getBoundingClientRect = () => ({ top: 10, bottom: 200, width: 300 }) as DOMRect
  act(() => {
    window.dispatchEvent(
      new MessageEvent('message', {
        source: window,
        data: {
          jsonrpc: '2.0',
          id: 1,
          method: PLUGIN_METHOD.message,
          params: { content: { type: 'text', text: 'hi' } },
        },
      }),
    )
  })
  await new Promise((resolve) => setTimeout(resolve, 10))
  expect(host.sendMessage).not.toHaveBeenCalled()
})

test('a plugin that fails, or whose view does not load, gives way to the code with a note', async () => {
  const { show } = rig()
  const first = render(show('```chart\n{"a":1}\n```'))
  // The first error builds the frame again (it may be late); the second on the same text is final.
  say(await frameOf(first.container), PLUGIN_METHOD.error, { message: 'Unexpected token' })
  expect(first.container.querySelector('.ui-plugin__note')).toBeNull()
  say(await frameOf(first.container), PLUGIN_METHOD.error, { message: 'Unexpected token' })
  expect(first.container.querySelector('iframe')).toBeNull()
  expect(first.container.querySelector('.ui-plugin__note')?.textContent).toContain('Charts')
  expect(first.container.querySelector('.ui-plugin .ui-codeblock pre')?.textContent).toContain(
    '{"a":1}',
  )
  first.unmount()

  const broken = rig({ view: () => Promise.reject(new Error('no such plugin')) })
  const second = render(broken.show('```chart\n{"a":1}\n```'))
  await waitFor(() => expect(second.container.querySelector('.ui-plugin__note')).not.toBeNull())
  expect(second.container.querySelector('.ui-plugin .ui-codeblock')).not.toBeNull()
})

// A plugin may fail on a text that was not all there yet — the answer seemed done for a moment and
// a script ran half-written. The failure is that text's: the block, once its text goes on, is
// drawn again; a view that did not load stays failed whatever the text.
test('a plugin that failed on a text gets the next text in a frame again (prod 0.28 check)', async () => {
  const { show } = rig()
  const { container, rerender } = render(show('```chart\n{"a":', false))
  say(await frameOf(container), PLUGIN_METHOD.error, { message: 'Invalid or unexpected token' })
  say(await frameOf(container), PLUGIN_METHOD.error, { message: 'Invalid or unexpected token' })
  expect(container.querySelector('.ui-plugin__note')).not.toBeNull()
  rerender(show('```chart\n{"a":1}\n```'))
  await frameOf(container)
  expect(container.querySelector('.ui-plugin__note')).toBeNull()

  const broken = rig({ view: () => Promise.reject(new Error('no such plugin')) })
  const second = render(broken.show('```chart\n{"a":', false))
  await waitFor(() => expect(second.container.querySelector('.ui-plugin__note')).not.toBeNull())
  second.rerender(broken.show('```chart\n{"a":1}\n```'))
  expect(second.container.querySelector('.ui-plugin__note')).not.toBeNull()
})

// Prod 0.28, second look: the frame's error comes after the block has gone on — the failure is the
// text the frame was given whole, not the one the answer holds by then.
test('a failure that arrives after the text went on still lets the new text draw', async () => {
  const { show } = rig()
  const { container, rerender } = render(show('```chart\n{"a":', false))
  const frame = await frameOf(container)
  rerender(show('```chart\n{"a":1}\n```'))
  say(frame, PLUGIN_METHOD.error, { message: 'Unexpected end of input' })
  await frameOf(container)
  expect(container.querySelector('.ui-plugin__note')).toBeNull()
})

test('a theme switch reaches the plugin without rebuilding its frame', async () => {
  const { show } = rig()
  const { container } = render(show('```chart\n{"a":1}\n```'))
  const frame = await frameOf(container)
  const posted: { method?: string; params?: { theme?: string } }[] = []
  frame.contentWindow!.postMessage = ((message: never) => void posted.push(message)) as never
  say(frame, PLUGIN_METHOD.initialized)
  act(() => document.documentElement.classList.add('dark'))
  await waitFor(() =>
    expect(posted.at(-1)).toMatchObject({
      method: PLUGIN_METHOD.hostChanged,
      params: { theme: 'dark' },
    }),
  )
  expect(container.querySelector('iframe')).toBe(frame)
  document.documentElement.classList.remove('dark')
})

test('a theme that is neither light nor dark reaches the plugin by its colours alone', async () => {
  const root = document.documentElement
  root.style.setProperty('--background', '#f4ecd8')
  root.style.setProperty('--chart-1', '#8a4b00')
  const { show } = rig()
  const { container } = render(show('```chart\n{"a":1}\n```'))
  const frame = await frameOf(container)
  expect(frame.srcdoc).toContain('--color-background-primary:#f4ecd8')
  expect(frame.srcdoc).toContain('--chart-1:#8a4b00')
  const posted: {
    method?: string
    params?: { styles?: { variables?: Record<string, string> } }
  }[] = []
  frame.contentWindow!.postMessage = ((message: never) => void posted.push(message)) as never
  say(frame, PLUGIN_METHOD.initialized)
  act(() => root.style.setProperty('--background', '#102030'))
  await waitFor(() =>
    expect(posted.at(-1)?.params?.styles?.variables?.['--color-background-primary']).toBe(
      '#102030',
    ),
  )
  expect(container.querySelector('iframe')).toBe(frame)
  root.removeAttribute('style')
})

test('the frame says it is being prepared, then written, and takes presses only once whole (#1271)', async () => {
  const { show } = rig()
  const { container, rerender } = render(show('```chart\n{"a":', true))
  expect(container.querySelector('.ui-plugin__wait')).not.toBeNull()
  const frame = await frameOf(container)
  say(frame, PLUGIN_METHOD.size, { height: 1 })
  expect(container.querySelector('.ui-plugin__wait')).not.toBeNull()
  say(frame, PLUGIN_METHOD.size, { height: 120 })
  expect(container.querySelector('.ui-plugin__wait')).toBeNull()
  expect(container.querySelector('.ui-plugin__writing')).not.toBeNull()
  expect(frame.style.pointerEvents).toBe('none')
  rerender(show('```chart\n{"a":1}\n```'))
  expect(container.querySelector('.ui-plugin__writing')).toBeNull()
  expect((await frameOf(container)).style.pointerEvents).toBe('')
})

test('the model is told why its block failed (#1271)', async () => {
  const setFailure = vi.fn()
  const { show } = rig({ setFailure })
  const { container } = render(show('```chart\n{"a":1}\n```'))
  say(await frameOf(container), PLUGIN_METHOD.error, { message: 'x is null' })
  expect(setFailure).not.toHaveBeenCalled()
  say(await frameOf(container), PLUGIN_METHOD.error, { message: 'x is null' })
  expect(setFailure.mock.calls).toEqual([['msg_1:0', 'x is null', charts]])
})

test('a script that failed before the block was finished is told once it is finished (#1278)', async () => {
  const setFailure = vi.fn()
  const { show } = rig({ setFailure })
  const { container, rerender } = render(show('```chart\n{"a":1}', true))
  say(await frameOf(container), PLUGIN_METHOD.error, { message: 'x is null' })
  say(await frameOf(container), PLUGIN_METHOD.error, { message: 'x is null' })
  expect(setFailure).not.toHaveBeenCalled()
  rerender(show('```chart\n{"a":1}\n```', true))
  rerender(show('```chart\n{"a":1}\n```\n\nDone.'))
  expect(setFailure.mock.calls).toEqual([['msg_1:0', 'x is null', charts]])
})

test('the model is told even when the app takes the failed frame away at once (#1278)', async () => {
  const setFailure = vi.fn()
  const { host } = rig({ setFailure })
  const block = { name: 'chart', text: '{"a":1}', complete: true }
  function App() {
    const [failed, setFailed] = useState('')
    if (failed) return <p>{failed}</p>
    return (
      <PluginFrame
        plugin={charts}
        host={host}
        block={block}
        frameKey="msg_1:0"
        onFailure={setFailed}
      />
    )
  }
  const { container } = render(<App />)
  say(await frameOf(container), PLUGIN_METHOD.error, { message: 'x is null' })
  say(await frameOf(container), PLUGIN_METHOD.error, { message: 'x is null' })
  expect(container.textContent).toBe('x is null')
  expect(setFailure.mock.calls).toEqual([['msg_1:0', 'x is null', charts]])
})
