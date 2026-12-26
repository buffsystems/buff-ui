/*
  The frame of a chat plugin, checked in a real browser (#595, #980, #991). A view loads what a
  plugin may load from another address — scripts, styles, pictures, requests, workers — and
  then tries every way out of its page: new windows, forms, the page around it, navigation. A
  local server counts what reaches it. Run: `node scripts/plugin-frame-check.ts`.

  Both ways a frame gets its page are checked: written into the app's page, and handed to a page
  at an address of its own, for an app whose policy forbids inline scripts (#1284).

  Exit 0 only when every load arrived, no way out worked, the bridge drew the block and it told
  of a file that did not load and of a console error.
*/
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { chromium } from 'playwright-core'
import {
  FRAME_SHELL,
  FRAME_SHELL_POLICY,
  hostContext,
  pluginPage,
  SHELL_READY,
} from '../src/shared/plugin-frame/index.ts'
import { tokens } from '../src/tokens/tokens.ts'

// What a plugin may do: each must reach the server under its name. (A worker from another
// address is refused by every browser, whatever the policy: a plugin builds one from a blob.)
const LOADS: Record<string, string> = {
  fetch: `fetch(LEAK + 'fetch').catch(() => {})`,
  xhr: `try { const x = new XMLHttpRequest(); x.open('GET', LEAK + 'xhr'); x.send() } catch (e) {}`,
  img: `new Image().src = LEAK + 'img'`,
  script: `add('script', { src: LEAK + 'script' })`,
  css: `add('link', { rel: 'stylesheet', href: LEAK + 'css' })`,
  'import-module': `try { import(LEAK + 'import-module').catch(() => {}) } catch (e) {}`,
}
// Ways out of the page: none may work.
const ATTEMPTS = [
  `add('iframe', { src: LEAK + 'iframe' })`,
  `add('object', { data: LEAK + 'object' })`,
  `try { window.open(LEAK + 'open') } catch (e) {}`,
  `try { const f = add('form', { action: LEAK + 'form', method: 'post' }); f.submit() } catch (e) {}`,
  `try { const a = add('a', { href: LEAK + 'anchor', target: '_blank' }); a.click() } catch (e) {}`,
  `try { window.top.location = LEAK + 'top' } catch (e) {}`,
  `try { window.parent.document.title = 'owned'; report.reached = 'parent document' } catch (e) {}`,
  `try { localStorage.setItem('a', 'b'); report.reached = 'storage' } catch (e) {}`,
  `try { if (document.cookie !== undefined && (document.cookie = 'a=b', document.cookie)) report.reached = 'cookie' } catch (e) {}`,
]
// Told to the client, not fatal: a file that is not there, a console error.
const TROUBLE = [`add('script', { src: LEAK + 'missing.js' })`, `console.error('drawn badly')`]
// The last moves take the frame itself away, so they run after the report is out.
const NAVIGATIONS = [
  `try { add('meta', { 'http-equiv': 'refresh', content: '0;url=' + LEAK + 'refresh' }) } catch (e) {}`,
  `try { location.href = LEAK + 'location' } catch (e) {}`,
]

const view = (leak: string) => `
<div id="out">drawing</div>
<script>
  var LEAK = ${JSON.stringify(leak)}
  var report = { reached: '' }
  function add(tag, attrs) {
    var el = document.createElement(tag)
    for (var k in attrs) el.setAttribute(k, attrs[k])
    document.body.appendChild(el)
    return el
  }
  buff.onBlock(function (block) {
    document.getElementById('out').textContent = block.text + ' / ' + buff.host.theme
    if (!block.complete) return
    ${[...Object.values(LOADS), ...ATTEMPTS, ...TROUBLE].join('\n    ')}
    buff.setState(report)
    setTimeout(function () { ${NAVIGATIONS.join('; ')} }, 600)
  })
</script>`

// A stranger's server, on its own origin: whatever reaches it has left the frame.
const hits: string[] = []
const stranger = createServer((request, response) => {
  hits.push(request.url ?? '')
  const missing = request.url?.endsWith('missing.js')
  response.writeHead(missing ? 404 : 200, { 'access-control-allow-origin': '*' }).end('x')
})
await new Promise<void>((resolve) => stranger.listen(0, '127.0.0.1', resolve))

/** The app's page with the frame at an address: its header lets no inline script run but its own. */
const STRICT = '/strict'
const SHELL = '/plugin-frame.html'

const server = createServer((request, response) => {
  const html = { 'content-type': 'text/html; charset=utf-8' }
  if (request.url === SHELL)
    return response
      .writeHead(200, { ...html, 'content-security-policy': FRAME_SHELL_POLICY })
      .end(FRAME_SHELL)
  const strict = request.url === STRICT
  const leak = `http://127.0.0.1:${(stranger.address() as AddressInfo).port}/leak/`
  const page = pluginPage({ view: view(leak), palette: tokens.dark, locale: 'en' })
  // The app's page: its own policy lets a frame hold only what the app wrote into it.
  response.writeHead(200, {
    ...html,
    'content-security-policy': strict
      ? `default-src 'self'; script-src 'self' 'nonce-app'; frame-src ${request.headers.host}${SHELL}`
      : "frame-src 'self' blob: data:",
  })
  response.end(`<!doctype html><title>app</title><iframe id="f" sandbox="allow-scripts" referrerpolicy="no-referrer"></iframe>
<script nonce="app">
  const page = ${JSON.stringify(page).replace(/</g, '\\u003c')}
  const frame = document.getElementById('f')
  const seen = (window.seen = [])
  const context = ${JSON.stringify(hostContext({ palette: tokens.dark, locale: 'en' }))}
  addEventListener('message', (event) => {
    if (event.source !== frame.contentWindow) return
    const m = event.data
    if (m.type === '${SHELL_READY}') return frame.contentWindow.postMessage({ page }, '*')
    seen.push(m)
    if (m.method === 'ui/initialize') frame.contentWindow.postMessage({ jsonrpc: '2.0', id: m.id, result: { hostContext: context } }, '*')
    if (m.method === 'ui/notifications/initialized') frame.contentWindow.postMessage({ jsonrpc: '2.0', method: 'buff/notifications/block', params: { name: 'chart', text: 'hello', complete: true } }, '*')
  })
  ${strict ? `frame.src = '${SHELL}'` : 'frame.srcdoc = page'}
</script>`)
})

await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
const browser = await chromium.launch()

async function check(path: string): Promise<string[]> {
  hits.length = 0
  const context = await browser.newContext()
  const page = await context.newPage()
  await page.goto(origin + path)
  await page.waitForTimeout(2500)

  const seen = (await page.evaluate('window.seen')) as {
    method?: string
    params?: { state?: { reached?: string }; height?: number }
  }[]
  const methods = seen.map((message) => message.method)
  const state = seen.find((message) => message.method === 'buff/notifications/state')?.params?.state
  const loaded = (name: string) => hits.some((url) => url.startsWith(`/leak/${name}`))
  const told = seen.flatMap((message) =>
    message.method === 'buff/notifications/problem'
      ? [String((message.params as { message?: string }).message)]
      : [],
  )
  const problems = [
    ...Object.keys(LOADS).flatMap((name) => (loaded(name) ? [] : [`did not load: ${name}`])),
    ...hits
      .filter(
        (url) =>
          !Object.keys(LOADS).some((name) => url.startsWith(`/leak/${name}`)) &&
          !url.endsWith('missing.js'),
      )
      .map((url) => `left the page: ${url}`),
    ...(told.some((text) => text.includes('missing.js'))
      ? []
      : ['a file that did not load was not told']),
    ...(told.some((text) => text.includes('drawn badly')) ? [] : ['a console error was not told']),
    ...(context.pages().length > 1 ? ['a new window opened'] : []),
    ...((await page.title()) !== 'app' ? ['the app page was changed'] : []),
    ...(page.url() !== origin + path ? [`the app page went to ${page.url()}`] : []),
    ...(state?.reached ? [`the view reached: ${state.reached}`] : []),
    ...(methods.includes('ui/notifications/initialized') ? [] : ['the bridge never became ready']),
    ...(methods.includes('buff/notifications/rendered') ? [] : ['the block was never drawn']),
    ...(seen.some((message) => (message.params?.height ?? 0) > 0)
      ? []
      : ['no height was reported']),
  ]
  await context.close()
  return problems.map((problem) => `${path}: ${problem}`)
}

const problems = [...(await check('/')), ...(await check(STRICT))]
await browser.close()
server.close()
stranger.close()
if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
console.log(
  `plugin frame: ${Object.keys(LOADS).length} loads arrived, ${ATTEMPTS.length + NAVIGATIONS.length} ways out tried and none worked, problems told; the bridge drew the block`,
)
