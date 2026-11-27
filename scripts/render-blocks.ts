/*
  Draws blocks of a chat plugin in the real frame and reports what happened (#595): for each
  block — «drawn» with its height, or the error the view threw — and a screenshot per block.
  A plugin author's check outside the app: `node scripts/render-blocks.ts <view.html> <blocks.json> <out dir> [light|dark] [width]`,
  where blocks.json is [{ "name": "...", "block": "chart", "text": "..." }].

  Exit 0 only when every block drew.
*/
import { mkdirSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { chromium } from 'playwright-core'
import { hostContext, pluginPage } from '../src/shared/plugin-frame/index.ts'
import { tokens } from '../src/tokens/tokens.ts'

const [viewFile, blocksFile, out, scheme = 'light', width = '720'] = process.argv.slice(2)
if (!viewFile || !blocksFile || !out) {
  console.error('usage: render-blocks.ts <view.html> <blocks.json> <out dir> [light|dark] [width]')
  process.exit(2)
}
const palette = scheme === 'dark' ? tokens.dark : tokens.light
const view = readFileSync(viewFile, 'utf8')
const blocks = JSON.parse(readFileSync(blocksFile, 'utf8')) as {
  name: string
  block: string
  text: string
}[]
mkdirSync(out, { recursive: true })

const page = pluginPage({ view, palette, locale: 'ru' })
const safe = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c')
const server = createServer((_request, response) => {
  response.writeHead(200, {
    'content-type': 'text/html; charset=utf-8',
    'content-security-policy': 'frame-src blob: data:',
  })
  response.end(`<!doctype html><html style="color-scheme:${scheme === 'dark' ? 'dark' : 'light'}"><body style="margin:0;padding:16px;background:${palette.background}">
<iframe id="f" sandbox="allow-scripts" style="border:0;width:100%;height:160px;display:block"></iframe>
<script>
  const frame = document.getElementById('f')
  const context = ${safe(hostContext({ palette, locale: 'ru' }))}
  window.outcome = null
  window.show = (block) => {
    window.outcome = null
    window.block = block
    frame.srcdoc = ${safe(page)}
  }
  addEventListener('message', (event) => {
    if (event.source !== frame.contentWindow) return
    const m = event.data
    const post = (message) => frame.contentWindow.postMessage({ jsonrpc: '2.0', ...message }, '*')
    if (m.method === 'ui/initialize') post({ id: m.id, result: { hostContext: context } })
    if (m.method === 'ui/notifications/initialized') post({ method: 'buff/notifications/block', params: window.block })
    if (m.method === 'ui/notifications/size-changed') frame.style.height = m.params.height + 'px'
    if (m.method === 'buff/notifications/rendered') window.outcome = { ok: true, height: m.params.height }
    if (m.method === 'buff/notifications/error') window.outcome = { ok: false, error: m.params.message }
    if (m.id !== undefined && m.method !== 'ui/initialize') post({ id: m.id, result: {} })
  })
</script>`)
})
await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
const browser = await chromium.launch()
const tab = await browser.newPage({ viewport: { width: Number(width), height: 900 } })
const errors: string[] = []
tab.on('console', (message) => {
  if (message.type() === 'error') errors.push(message.text())
})
await tab.goto(`http://127.0.0.1:${(server.address() as AddressInfo).port}/`)

let failed = 0
for (const block of blocks) {
  errors.length = 0
  await tab.evaluate((given) => (window as unknown as { show(b: unknown): void }).show(given), {
    name: block.block,
    text: block.text,
    complete: true,
  })
  const outcome = (await tab
    .waitForFunction('window.outcome', undefined, { timeout: 8000 })
    .then((handle) => handle.jsonValue())
    .catch(() => ({ ok: false, error: 'no answer from the view in 8 s' }))) as {
    ok: boolean
    height?: number
    error?: string
  }
  // Charts animate in: the picture is taken when they have settled.
  await tab.waitForTimeout(1200)
  await tab.screenshot({ path: `${out}/${block.name}-${scheme}.png`, fullPage: true })
  const empty = outcome.ok && !outcome.height
  const warned = errors.filter((text) => !/Content Security Policy/.test(text))
  if (!outcome.ok || empty || warned.length) failed++
  console.log(
    `${outcome.ok && !empty && !warned.length ? 'ok  ' : 'FAIL'} ${block.name}: ${
      outcome.ok ? `drawn, ${outcome.height} px` : outcome.error
    }${warned.length ? ` | console: ${warned.join(' | ').slice(0, 300)}` : ''}`,
  )
}
await browser.close()
server.close()
console.log(`${blocks.length - failed}/${blocks.length} drew (${scheme}, ${width} px)`)
process.exit(failed ? 1 : 0)
