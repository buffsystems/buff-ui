// `make shots` (#969): photographs stories of the static Storybook at four viewports, in both
// themes and both languages, into shots/<story>/<viewport>-<lang>-<theme>.png.
//   node scripts/story-shots.ts [prefix …]        default prefix: chat-
//   SHOTS_OUT=<dir>   where to write (default: shots)
//   CHROME=<path>     a browser to use instead of Playwright's own
import { createReadStream, existsSync, mkdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import { dirname, extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { AddressInfo } from 'node:net'
import { createServer, type Server } from 'node:http'
import { chromium, type Browser } from 'playwright-core'
import {
  pickStories,
  SHORT_VIEWPORTS,
  shotPath,
  shotUrl,
  VARIANTS,
  VIEWPORTS,
  type Viewport,
} from './shot-plan.ts'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const site = join(root, 'storybook-static')
const out = resolve(root, process.env.SHOTS_OUT ?? 'shots')
const prefixes = process.argv.slice(2).length ? process.argv.slice(2) : ['chat-']

const TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
}

function serve(): Promise<Server> {
  const server = createServer((request, response) => {
    const path = normalize(decodeURIComponent(new URL(request.url ?? '/', 'http://x').pathname))
    const file = join(site, path === '/' ? 'index.html' : path)
    if (!file.startsWith(site) || !existsSync(file) || !statSync(file).isFile()) {
      response.writeHead(404).end()
      return
    }
    response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' })
    createReadStream(file).pipe(response)
  })
  return new Promise((done) => server.listen(0, '127.0.0.1', () => done(server)))
}

async function shoot(
  browser: Browser,
  origin: string,
  viewport: Viewport,
  stories: string[],
): Promise<string[]> {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    hasTouch: viewport.touch,
    isMobile: viewport.touch,
    reducedMotion: 'reduce',
  })
  // A still picture: nothing is caught half-way through a fade or a theme's colour change.
  await context.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      const style = document.createElement('style')
      style.textContent =
        '*,*::before,*::after{transition:none!important;animation:none!important;caret-color:transparent!important}'
      document.head.append(style)
    })
  })
  const page = await context.newPage()
  const failed: string[] = []
  for (const story of stories) {
    for (const variant of VARIANTS) {
      const file = join(out, shotPath(story, viewport.name, variant))
      mkdirSync(dirname(file), { recursive: true })
      // A busy machine can miss one load: the picture is tried once more before it counts as failed.
      const take = async (): Promise<void> => {
        await page.goto(shotUrl(origin, story, variant), { waitUntil: 'load', timeout: 30000 })
        await page.waitForSelector('#storybook-root > *, [role="dialog"]', {
          state: 'attached',
          timeout: 15000,
        })
        await page.evaluate(() => document.fonts.ready)
        const broken = await page.locator('.sb-errordisplay:visible').count()
        if (broken) throw new Error('the story threw')
        await page.waitForTimeout(200)
        await page.screenshot({ path: file })
      }
      try {
        await take().catch(take)
      } catch (error) {
        failed.push(
          `${story} ${viewport.name} ${variant.lang} ${variant.theme}: ${error instanceof Error ? error.message : String(error)}`,
        )
      }
    }
  }
  await context.close()
  return failed
}

if (!existsSync(join(site, 'index.json'))) {
  console.error('storybook-static is missing: run `make build-storybook` first')
  process.exit(1)
}
const stories = pickStories(JSON.parse(readFileSync(join(site, 'index.json'), 'utf8')), prefixes)
if (stories.length === 0) {
  console.error(`no stories start with ${prefixes.join(', ')}`)
  process.exit(1)
}
for (const story of stories) rmSync(join(out, story), { recursive: true, force: true })

const ALL = [...VIEWPORTS, ...SHORT_VIEWPORTS]
const server = await serve()
const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined })
try {
  const failed = (await Promise.all(ALL.map((v) => shoot(browser, origin, v, stories)))).flat()
  const total = stories.length * ALL.length * VARIANTS.length
  console.log(`${total - failed.length} of ${total} shots in ${out} (${stories.length} stories)`)
  if (failed.length) {
    console.error(failed.join('\n'))
    process.exitCode = 1
  }
} finally {
  await browser.close()
  server.close()
}
