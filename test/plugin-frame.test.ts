// Chat plugins (#595, #980): the frame's page, the bridge inside it and the client's side.
import { describe, expect, it, vi } from 'vitest'
import { BRIDGE_FUNCTION } from '../src/shared/plugin-frame/bridge.ts'
import { readFileSync } from 'node:fs'
import { buildKit } from '../src/shared/plugin-frame/kit.ts'
import { tokens } from '../src/tokens/index.ts'
import {
  createPluginHost,
  FRAME_POLICY,
  KIT_CSS,
  hostContext,
  PLUGIN_LIMITS,
  PLUGIN_METHOD,
  pluginPage,
  pluginVariables,
  readPluginMessage,
  type PluginBlock,
} from '../src/shared/plugin-frame/index.ts'

const tick = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('the page of a frame', () => {
  const page = pluginPage({
    view: '<div id="app"></div><script>buff.onBlock(draw)</script>',
    palette: tokens.dark,
    locale: 'ru',
  })

  it('lets a plugin load from any address but never leave its page', () => {
    const allowed = (directive: string) =>
      new RegExp(`(?:^|; )${directive} ([^;]*)`).exec(FRAME_POLICY)?.[1]?.split(' ') ?? []
    for (const directive of [
      'script-src',
      'style-src',
      'img-src',
      'font-src',
      'media-src',
      'connect-src',
      'worker-src',
    ])
      expect(allowed(directive)).toContain('*')
    expect(FRAME_POLICY).toContain("form-action 'none'")
    expect(FRAME_POLICY).toContain("base-uri 'none'")
    expect(page).toContain(`http-equiv="Content-Security-Policy" content="${FRAME_POLICY}"`)
  })
  it('puts the policy, the theme and the bridge before the view', () => {
    const at = (text: string) => page.indexOf(text)
    expect(at('Content-Security-Policy')).toBeGreaterThan(0)
    expect(at('Content-Security-Policy')).toBeLessThan(at('window.buff'))
    expect(at('window.buff')).toBeLessThan(at('<div id="app">'))
    expect(page).toContain('<html lang="ru" data-theme="dark"')
    expect(page).toContain(`--chart-1:${pluginVariables(tokens.dark)['--chart-1']}`)
  })
  it("carries the app's fonts inside: the stacks as variables, the faces as data in the page", () => {
    const fonts = {
      sans: "'Inter', sans-serif",
      faces: "@font-face{font-family:'Inter';src:url(data:font/woff2;base64,AAAA)}</style><script>",
    }
    const withFonts = pluginPage({ view: '', palette: tokens.light, locale: 'en', fonts })
    expect(withFonts).toContain("--font-sans:'Inter', sans-serif")
    expect(withFonts).toContain('src:url(data:font/woff2;base64,AAAA)')
    expect(withFonts).not.toContain('AAAA)}</style><script>')
    expect(pluginVariables(tokens.light, fonts)['--font-mono']).toContain('Geist Mono')
  })
  it("brings the design system's own components: a plugin's button is the app's button", () => {
    const kit = buildKit((name) =>
      readFileSync(new URL(`../styles/components/${name}.css`, import.meta.url), 'utf8'),
    )
    // The generated text is in step with the stylesheets: run `make gen` after changing either.
    expect(KIT_CSS).toBe(kit)
    for (const rule of [
      '.ui-btn--outline{',
      '.ui-btn--primary{',
      '.ui-table th{',
      '.ui-badge{',
      '.ui-callout{',
      '.ui-skeleton{',
      '.ui-input{',
    ])
      expect(KIT_CSS.includes(rule)).toBe(true)
    expect(page.includes(KIT_CSS)).toBe(true)
    // Nothing in it reaches the network, and it stays in its layer: the plugin's own rules win.
    expect(KIT_CSS).not.toMatch(/@import|url\((?!["']?data:)/)
    expect(KIT_CSS.startsWith('@layer base,components;')).toBe(true)
    const names = pluginVariables(tokens.dark)
    for (const name of [
      '--background',
      '--foreground',
      '--border',
      '--primary',
      '--muted-foreground',
      '--ring',
      '--radius-lg',
    ])
      expect(names[name]).toBeTruthy()
    expect(page).toContain('<html lang="ru" data-theme="dark" class="dark">')
  })
  it('follows any theme the app paints: a third palette needs no name, only its colours', () => {
    const sepia = {
      ...tokens.light,
      background: '#f4ecd8',
      foreground: '#3b2f1e',
      chart1: '#8a4b00',
    }
    const context = hostContext({ palette: sepia, locale: 'en' })
    expect(context.theme).toBe('light')
    expect(context.styles.variables['--color-background-primary']).toBe('#f4ecd8')
    expect(context.styles.variables['--chart-1']).toBe('#8a4b00')
    const night = { ...tokens.dark, background: '#000000' }
    expect(hostContext({ palette: night, locale: 'en' }).theme).toBe('dark')
    expect(pluginPage({ view: '', palette: sepia, locale: 'en' })).toContain(
      '--color-text-primary:#3b2f1e',
    )
  })
  it('gives the design system by theme: surfaces, text, the chart series', () => {
    const light = pluginVariables(tokens.light)
    const dark = pluginVariables(tokens.dark)
    expect(light['--color-background-primary']).toBe('#ffffff')
    expect(dark['--color-text-primary']).not.toBe(light['--color-text-primary'])
    for (let slot = 1; slot <= 8; slot++) expect(light[`--chart-${slot}`]).toMatch(/^#[0-9a-f]{6}$/)
    expect(light['--font-sans']).toContain('Geist')
    expect(
      Object.values(light).every((value) => typeof value === 'string' && value.length > 0),
    ).toBe(true)
  })
})

describe('reading what a frame says', () => {
  it('takes an object or its JSON text; a request has an id, a notification does not', () => {
    expect(
      readPluginMessage({ jsonrpc: '2.0', id: 1, method: 'ui/initialize', params: {} }),
    ).toEqual({
      kind: 'request',
      id: 1,
      method: 'ui/initialize',
      params: {},
    })
    expect(readPluginMessage('{"jsonrpc":"2.0","method":"x"}')).toEqual({
      kind: 'notification',
      method: 'x',
      params: {},
    })
  })
  it('drops anything else', () => {
    for (const junk of [
      null,
      'nope',
      42,
      {},
      { jsonrpc: '1.0', method: 'x' },
      { jsonrpc: '2.0' },
      [1],
    ])
      expect(readPluginMessage(junk)).toBeUndefined()
  })
})

function hostRig(over: Partial<Parameters<typeof createPluginHost>[0]> = {}) {
  const posted: Record<string, unknown>[] = []
  const state = {
    block: { name: 'chart', text: '{"a":1', complete: false } as PluginBlock,
    active: true,
  }
  const calls = {
    height: vi.fn(),
    rendered: vi.fn(),
    error: vi.fn(),
    problem: vi.fn(),
    message: vi.fn(),
    context: vi.fn(),
    link: vi.fn(() => true),
    state: vi.fn(),
  }
  const host = createPluginHost({
    post: (message) => posted.push(message),
    context: () => hostContext({ palette: tokens.light, locale: 'en' }),
    block: () => state.block,
    active: () => state.active,
    onHeight: calls.height,
    onRendered: calls.rendered,
    onError: calls.error,
    onProblem: calls.problem,
    onMessage: calls.message,
    onContext: calls.context,
    onLink: calls.link,
    onState: calls.state,
    ...over,
  })
  const say = (method: string, params: unknown = {}, id?: number) =>
    host.receive({ jsonrpc: '2.0', method, params, ...(id === undefined ? {} : { id }) })
  const answer = (id: number) => posted.find((message) => message.id === id)
  return { host, posted, state, calls, say, answer }
}

describe("the client's side", () => {
  it('answers the first word with the host context and sends the block once the plugin is ready', () => {
    const rig = hostRig()
    rig.say(PLUGIN_METHOD.initialize, {}, 1)
    expect(rig.answer(1)).toMatchObject({
      result: { hostContext: { theme: 'light', locale: 'en' } },
    })
    rig.host.blockChanged()
    expect(rig.posted).toHaveLength(1)
    rig.say(PLUGIN_METHOD.initialized)
    expect(rig.posted[1]).toEqual({
      jsonrpc: '2.0',
      method: PLUGIN_METHOD.block,
      params: rig.state.block,
    })
  })
  it('passes on the growing block and a changed theme', () => {
    const rig = hostRig()
    rig.say(PLUGIN_METHOD.initialized)
    rig.state.block = { name: 'chart', text: '{"a":1}', complete: true }
    rig.host.blockChanged()
    rig.host.contextChanged()
    expect(rig.posted.map((message) => message.method)).toEqual([
      PLUGIN_METHOD.block,
      PLUGIN_METHOD.block,
      PLUGIN_METHOD.hostChanged,
    ])
    expect(rig.posted[1]!.params).toEqual(rig.state.block)
  })
  it('reports height, a drawn block, an error, a problem and kept state', () => {
    const rig = hostRig()
    rig.say(PLUGIN_METHOD.problem, { message: 'console.error: no data' })
    expect(rig.calls.problem).toHaveBeenCalledWith('console.error: no data')
    rig.say(PLUGIN_METHOD.size, { height: 211.2 })
    rig.say(PLUGIN_METHOD.size, { height: 'tall' })
    rig.say(PLUGIN_METHOD.rendered)
    rig.say(PLUGIN_METHOD.error, { message: 'x'.repeat(5000) })
    rig.say(PLUGIN_METHOD.state, { state: { hidden: ['a'] } })
    rig.say(PLUGIN_METHOD.state, { state: 'x'.repeat(PLUGIN_LIMITS.stateChars + 1) })
    expect(rig.calls.height.mock.calls).toEqual([[212]])
    expect(rig.calls.rendered).toHaveBeenCalledTimes(1)
    expect(rig.calls.error.mock.calls[0]![0]).toHaveLength(PLUGIN_LIMITS.errorChars)
    expect(rig.calls.state.mock.calls).toEqual([[{ hidden: ['a'] }]])
  })
  it("sends a message into the chat in the person's name", async () => {
    const rig = hostRig()
    rig.say(
      PLUGIN_METHOD.message,
      { role: 'user', content: { type: 'text', text: ' Break down March ' } },
      7,
    )
    await tick()
    expect(rig.calls.message).toHaveBeenCalledWith('Break down March')
    expect(rig.answer(7)).toEqual({ jsonrpc: '2.0', id: 7, result: {} })
  })
  it('refuses a message that is empty, too long, or from a frame nobody is looking at', async () => {
    const rig = hostRig()
    rig.say(PLUGIN_METHOD.message, { content: { type: 'text', text: '  ' } }, 1)
    rig.say(
      PLUGIN_METHOD.message,
      { content: { type: 'text', text: 'x'.repeat(PLUGIN_LIMITS.messageChars + 1) } },
      2,
    )
    rig.state.active = false
    rig.say(PLUGIN_METHOD.message, { content: { type: 'text', text: 'hello' } }, 3)
    await tick()
    expect(rig.calls.message).not.toHaveBeenCalled()
    for (const id of [1, 2, 3]) expect(rig.answer(id)).toHaveProperty('error.message')
  })
  it('tells the plugin when the chat did not take the message', async () => {
    const rig = hostRig({ onMessage: () => Promise.reject(new Error('The chat is closed.')) })
    rig.say(PLUGIN_METHOD.message, { content: { type: 'text', text: 'hello' } }, 4)
    await tick()
    expect(rig.answer(4)).toMatchObject({ error: { message: 'The chat is closed.' } })
  })
  it('keeps the quiet context for the next message and clears it on an empty one', async () => {
    const rig = hostRig()
    rig.say(PLUGIN_METHOD.context, { content: [{ type: 'text', text: 'Filter: 2025' }] }, 1)
    rig.say(PLUGIN_METHOD.context, { content: [] }, 2)
    await tick()
    expect(rig.calls.context.mock.calls).toEqual([['Filter: 2025'], [undefined]])
    expect(rig.answer(2)).toHaveProperty('result')
  })
  it('opens only web addresses, and says when the person declined', async () => {
    const rig = hostRig({ onLink: () => false })
    rig.say(PLUGIN_METHOD.link, { url: 'javascript:alert(1)' }, 1)
    rig.say(PLUGIN_METHOD.link, { url: 'https://example.com/a' }, 2)
    await tick()
    expect(rig.answer(1)).toHaveProperty('error')
    expect(rig.answer(2)).toMatchObject({ error: { message: 'The person declined.' } })
  })
  it('answers an unknown request with an error instead of silence', () => {
    const rig = hostRig()
    rig.say('tools/call', {}, 9)
    expect(rig.answer(9)).toMatchObject({ error: { code: -32601 } })
  })
})

// The bridge runs against a stand-in window; the client's side above answers it, so the two
// halves of the protocol are tested against each other.
function bridgeRig(options: { native?: boolean } = {}) {
  const listeners: Record<string, ((event: Record<string, unknown>) => void)[]> = {}
  const root = {
    style: { setProperty: vi.fn(), colorScheme: '' },
    attributes: {} as Record<string, string>,
  }
  const document = {
    documentElement: {
      style: root.style,
      setAttribute: (name: string, value: string) => void (root.attributes[name] = value),
      getBoundingClientRect: () => ({ height: 120.4 }),
    },
  }
  const fromPlugin: unknown[] = []
  const logged: unknown[][] = []
  const window: Record<string, unknown> = {
    console: { error: (...values: unknown[]) => void logged.push(values) },
    addEventListener: (name: string, listener: (event: Record<string, unknown>) => void) =>
      void (listeners[name] ??= []).push(listener),
    parent: { postMessage: (message: unknown) => void fromPlugin.push(message) },
    ...(options.native
      ? { ReactNativeWebView: { postMessage: (text: string) => void fromPlugin.push(text) } }
      : {}),
  }
  const rig = hostRig({
    post: (message) => (window.__buffReceive as (m: unknown) => void)(message),
  })
  const install = new Function(`return ${BRIDGE_FUNCTION}`)() as (w: unknown, d: unknown) => void
  install(window, document)
  const pump = async () => {
    for (let round = 0; round < 5; round++) {
      await tick()
      for (const message of fromPlugin.splice(0)) rig.host.receive(message)
    }
  }
  const emit = (name: string, event: Record<string, unknown>) =>
    (listeners[name] ?? []).forEach((listener) => listener(event))
  type Buff = {
    host: { theme: string; locale: string }
    state: unknown
    onBlock: (listener: (block: PluginBlock) => unknown) => void
    sendMessage: (text: string) => Promise<unknown>
    updateContext: (text: string | null) => Promise<unknown>
    setState: (state: unknown) => void
  }
  return {
    rig,
    buff: window.buff as Buff,
    root,
    pump,
    emit,
    fromPlugin,
    logged,
    console: window.console as { error: (...values: unknown[]) => void },
  }
}

describe.each([{ native: false }, { native: true }])(
  'the bridge (phone web view: $native)',
  (options) => {
    it('a block whose own script failed is not told as drawn: the error stays the last word (#1271)', async () => {
      const { rig, buff, pump, emit } = bridgeRig(options)
      // The view puts the fragment's script into the page; the script's error is the page's.
      buff.onBlock(() => emit('error', { error: new Error('x is null') }))
      await pump()
      expect(rig.calls.error).toHaveBeenCalledWith('x is null')
      expect(rig.calls.rendered).not.toHaveBeenCalled()
    })

    it('introduces itself, takes the theme and receives the block', async () => {
      const { rig, buff, root, pump } = bridgeRig(options)
      const seen: PluginBlock[] = []
      buff.onBlock((block) => void seen.push(block))
      await pump()
      expect(buff.host).toMatchObject({ theme: 'light', locale: 'en' })
      expect(root.attributes).toMatchObject({ 'data-theme': 'light', lang: 'en' })
      expect(root.style.setProperty).toHaveBeenCalledWith(
        '--chart-1',
        pluginVariables(tokens.light)['--chart-1'],
      )
      expect(seen).toEqual([rig.state.block])
      expect(rig.calls.height).toHaveBeenCalledWith(121)
    })
    it('keeps quiet about an error in an unfinished block and reports one in a finished block', async () => {
      const { rig, buff, pump } = bridgeRig(options)
      buff.onBlock((block) => JSON.parse(block.text))
      await pump()
      expect(rig.calls.error).not.toHaveBeenCalled()
      expect(rig.calls.rendered).not.toHaveBeenCalled()
      rig.state.block = { name: 'chart', text: '{"a":', complete: true }
      rig.host.blockChanged()
      await pump()
      expect(rig.calls.error).toHaveBeenCalledTimes(1)
      rig.state.block = { name: 'chart', text: '{"a":1}', complete: true }
      rig.host.blockChanged()
      await pump()
      expect(rig.calls.rendered).toHaveBeenCalledTimes(1)
    })
    it('sends a message only after the person touched the plugin', async () => {
      const { rig, buff, pump, emit } = bridgeRig(options)
      await pump()
      await expect(buff.sendMessage('hello')).rejects.toThrow('only when the person')
      emit('pointerdown', { isTrusted: false })
      await expect(buff.sendMessage('hello')).rejects.toThrow()
      emit('pointerdown', { isTrusted: true })
      const sent = buff.sendMessage('Break down March')
      await pump()
      await expect(sent).resolves.toEqual({})
      expect(rig.calls.message).toHaveBeenCalledWith('Break down March')
    })
    it('passes the quiet context and kept state, and hears a refusal', async () => {
      const { rig, buff, pump, emit } = bridgeRig(options)
      await pump()
      const kept = buff.updateContext('Filter: 2025')
      buff.setState({ hidden: ['b'] })
      await pump()
      await expect(kept).resolves.toEqual({})
      expect(rig.calls.context).toHaveBeenCalledWith('Filter: 2025')
      expect(rig.calls.state).toHaveBeenCalledWith({ hidden: ['b'] })
      expect(buff.state).toEqual({ hidden: ['b'] })
      rig.state.active = false
      emit('click', { isTrusted: true })
      const refused = buff.sendMessage('hello').then(
        () => 'sent',
        (error: Error) => error.message,
      )
      await pump()
      expect(await refused).toContain('not on screen')
    })
    it('reports a script error of the plugin', async () => {
      const { rig, pump, emit } = bridgeRig(options)
      await pump()
      emit('error', { message: 'draw is not defined' })
      await pump()
      expect(rig.calls.error).toHaveBeenCalledWith('draw is not defined')
    })
    it('tells of what went wrong without stopping it: console errors, files not loaded, blocked requests', async () => {
      const { rig, pump, emit, console, logged } = bridgeRig(options)
      await pump()
      console.error('WebGL', { lost: true })
      emit('error', { target: { tagName: 'SCRIPT', src: 'https://cdn.example/three.js' } })
      emit('securitypolicyviolation', { violatedDirective: 'img-src', blockedURI: 'ftp://x' })
      await pump()
      expect(rig.calls.problem.mock.calls).toEqual([
        ['console.error: WebGL {"lost":true}'],
        ['Could not load https://cdn.example/three.js'],
        ['Blocked by the page policy: img-src ftp://x'],
      ])
      expect(rig.calls.error).not.toHaveBeenCalled()
      // The page's own console still gets it.
      expect(logged).toEqual([['WebGL', { lost: true }]])
      for (let i = 0; i < PLUGIN_LIMITS.problems + 5; i++) console.error('again')
      await pump()
      expect(rig.calls.problem).toHaveBeenCalledTimes(PLUGIN_LIMITS.problems)
    })
  },
)
