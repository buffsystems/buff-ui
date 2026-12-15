// Markdown of a chat answer as HTML (#969). Pure: no DOM. markdown-it with raw HTML off — an
// answer can never put a tag on the page — and three things the transcript needs on top:
//   - a code block is `div.ui-codeblock > div.__bar (language, wrap, copy) + pre.hljs`;
//   - a table sits in `div.ui-table-scroll`, a box that scrolls by itself;
//   - a path in backticks is `a.ui-path[data-md-path]` when `pathHref` knows where it leads;
//   - a formula is `.ui-math[data-md-math]` (#1029, markdown-math.ts), drawn by `math`.
// Pictures are drawn only where the app asks (`picture`, #1047): a file as the app read it, a
// web picture by its https address; otherwise what a picture names is shown instead.
import MarkdownIt from 'markdown-it'
import hljs from 'highlight.js/lib/common'
import { headingAnchors } from '../shared/markdown.ts'
import { markRules } from './markdown-marks.ts'
import { mathRules, type MathRenderer } from './markdown-math.ts'

export interface MarkdownWords {
  /** The copy button of a code block. */
  copy: string
  /** The line-wrap toggle of a code block. */
  wrap: string
  /** Names a table's scrolling box for assistive tech. */
  table: string
  /** Stands for the language of a block that names none. */
  code: string
}

export interface MarkdownOptions {
  words: MarkdownWords
  /** The address a file path leads to in the app; null — this text is not a path of ours. */
  pathHref?: (path: string) => string | null
  /**
   * Whether a chat plugin draws the code block of this name (#595). Such a block leaves an
   * empty numbered slot (`div.ui-plugin[data-md-plugin][data-md-plugin-n]`) for the frame.
   */
  plugins?: (block: string) => boolean
  /** Draws a formula (#1029); without it, and for one it cannot read, the source is shown. */
  math?: MathRenderer
  /** The text is shown as typed (#1038, the person's own message): formulas stay their source. */
  typed?: boolean
  /**
   * Pictures are drawn (#1047): a web one by its https address, a file by what this answers for
   * its path — an address to load; undefined — still being read (a quiet place for it); null —
   * not there (its path, as without this option).
   */
  picture?: (path: string) => string | null | undefined
  /**
   * The numbers of the attachments the message holds (#1146): their marks in the text
   * («[Картинка 1]») are presses, `button.ui-mark[data-md-mark]`.
   */
  marks?: ReadonlySet<number>
}

interface Env {
  options?: MarkdownOptions
  /** How many plugin slots this render has made. */
  slots?: number
}

/** A block of a chat plugin as it stands in the source. */
export interface PluginBlockSource {
  name: string
  text: string
  /** The fence is closed: the block is whole even if the answer is still being written. */
  closed: boolean
}

const md: MarkdownIt = new MarkdownIt({ html: false, linkify: true, breaks: true })
const esc = (text: string): string => md.utils.escapeHtml(text)
mathRules(md, (env) => ((env as Env).options?.typed ? 'typed' : (env as Env).options?.math))
markRules(md, (env) => (env as Env).options?.marks)

const readable = (href: string): string => {
  try {
    return decodeURI(href)
  } catch {
    return href
  }
}

// Only addresses with a scheme become links: `run-tests.sh` is a file, not a site.
md.linkify.set({ fuzzyLink: false, fuzzyEmail: false, fuzzyIP: false })

// A picture by address is never fetched: an answer must not make the browser call a stranger,
// and a file of the machine has no address here. What it names is shown instead — a link for a
// web address, the path (a link where the app knows it) for a file.
md.renderer.rules.image = (tokens, idx, _options, env: Env) => {
  const token = tokens[idx]!
  const src = token.attrGet('src') ?? ''
  const alt = token.content
  const picture = env.options!.picture
  if (picture && /^https:\/\//i.test(src))
    return `<img class="ui-md-picture" src="${esc(src)}" alt="${esc(alt)}" loading="lazy" referrerpolicy="no-referrer">`
  if (picture && !/^[a-z][a-z0-9+.-]*:/i.test(src)) {
    const path = readable(src)
    const url = picture(path)
    if (url === undefined)
      return `<span class="ui-md-picture ui-md-picture--wait" role="img" aria-label="${esc(alt || path)}"></span>`
    if (url !== null)
      return `<img class="ui-md-picture" src="${esc(url)}" alt="${esc(alt)}" data-md-image="${esc(path)}">`
  }
  if (/^https?:/i.test(src))
    return `<a href="${esc(src)}" target="_blank" rel="noopener noreferrer">${esc(alt || src)}</a>`
  const path = readable(src.replace(/^[a-z][a-z0-9+.-]*:(?=\/)/i, ''))
  const href = env.options!.pathHref?.(path) ?? null
  const code = `<code>${esc(path)}</code>`
  return href === null
    ? code
    : `<a class="ui-path" href="${esc(href)}" data-md-path="${esc(path)}">${code}</a>`
}

const languageOf = (info: string): string => info.trim().split(/\s+/)[0] ?? ''

/** A code block with its header: language, wrap, copy. */
export function codeBlockHtml(lang: string, content: string, words: MarkdownWords): string {
  const body =
    lang && hljs.getLanguage(lang)
      ? hljs.highlight(content, { language: lang, ignoreIllegals: true }).value
      : esc(content)
  const button = (action: string, label: string, more = ''): string =>
    `<button type="button" class="ui-codeblock__btn" data-md-action="${action}"${more}>${esc(label)}</button>`
  return (
    `<div class="ui-codeblock">` +
    `<div class="ui-codeblock__bar"><span class="ui-codeblock__lang">${esc(lang || words.code)}</span>` +
    button('wrap', words.wrap, ' aria-pressed="false"') +
    button('copy', words.copy) +
    `</div><pre class="hljs" tabindex="0"><code>${body}</code></pre></div>\n`
  )
}

md.renderer.rules.fence = (tokens, idx, _options, env: Env) => {
  const token = tokens[idx]!
  const lang = languageOf(token.info)
  if (lang && env.options!.plugins?.(lang)) {
    const n = env.slots ?? 0
    env.slots = n + 1
    return `<div class="ui-plugin" data-md-plugin="${esc(lang)}" data-md-plugin-n="${n}"></div>\n`
  }
  return codeBlockHtml(lang, token.content, env.options!.words)
}
// An indented block names no language: it is never a plugin's.
md.renderer.rules.code_block = (tokens, idx, _options, env: Env) =>
  codeBlockHtml('', tokens[idx]!.content, env.options!.words)

md.renderer.rules.table_open = (_tokens, _idx, _options, env: Env) =>
  `<div class="ui-table-scroll" tabindex="0" role="region" aria-label="${esc(env.options!.words.table)}"><table>\n`
md.renderer.rules.table_close = () => '</table></div>\n'

md.renderer.rules.link_open = (tokens, idx, options, _env, self) => {
  const href = tokens[idx]!.attrGet('href') ?? ''
  // A heading of the same text (#1001): the page scrolls to it, no tab opens.
  if (href.startsWith('#')) tokens[idx]!.attrSet('data-md-anchor', decodeAnchor(href.slice(1)))
  else {
    tokens[idx]!.attrSet('target', '_blank')
    tokens[idx]!.attrSet('rel', 'noopener noreferrer')
  }
  return self.renderToken(tokens, idx, options)
}

const decodeAnchor = (anchor: string): string => {
  try {
    return decodeURIComponent(anchor)
  } catch {
    return anchor
  }
}

// Each heading carries its anchor as GitHub makes it (#1001): a table of contents goes to it.
md.core.ruler.push('heading_anchors', (state) => {
  const opens = state.tokens.flatMap((t, i) => (t.type === 'heading_open' ? [i] : []))
  const names = headingAnchors(opens.map((i) => state.tokens[i + 1]?.content ?? ''))
  opens.forEach((i, n) => state.tokens[i]!.attrSet('data-md-heading', names[n]!))
})

md.renderer.rules.code_inline = (tokens, idx, _options, env: Env) => {
  const text = tokens[idx]!.content
  const href = env.options!.pathHref?.(text) ?? null
  const code = `<code>${esc(text)}</code>`
  return href === null
    ? code
    : `<a class="ui-path" href="${esc(href)}" data-md-path="${esc(text)}">${code}</a>`
}

// A link without a scheme is a path with no address here: the browser would resolve it against
// this site. The path itself is shown (and linked, when the app knows it — as any path is).
const ADDRESSABLE = /^(https?:|mailto:|#)/i
md.core.ruler.after('linkify', 'path_links', (state) => {
  for (const block of state.tokens) {
    if (block.type !== 'inline' || !block.children) continue
    const out: typeof block.children = []
    let path: string | null = null
    let inner: typeof block.children = []
    const make = (type: string, tag: string, content: string) =>
      Object.assign(new state.Token(type, tag, 0), { content, markup: tag ? '`' : '' })
    for (const token of block.children) {
      if (token.type === 'link_open' && !ADDRESSABLE.test(token.attrGet('href') ?? '')) {
        path = readable(token.attrGet('href') ?? '')
        inner = []
      } else if (token.type === 'link_close' && path !== null) {
        const label = inner
          .map((t) => t.content)
          .join('')
          .trim()
        const code = make('code_inline', 'code', path)
        out.push(
          ...(label === path || !label
            ? [code]
            : [...inner, make('text', '', ' ('), code, make('text', '', ')')]),
        )
        path = null
      } else if (path !== null) inner.push(token)
      else out.push(token)
    }
    block.children = out
  }
})

const clean = (source: string): string =>
  source.charCodeAt(0) === 0xfeff ? source.slice(1) : source

/** The answer's HTML; empty for an empty source. */
export function markdownHtml(source: string, options: MarkdownOptions): string {
  if (!source) return ''
  const env: Env = { options }
  return md.render(clean(source), env)
}

/**
 * The blocks chat plugins draw, in the order of their slots in `markdownHtml`. A fence still
 * open at the end of the text is a block the answer has not finished writing.
 */
export function pluginBlocks(
  source: string,
  plugins: (block: string) => boolean,
): PluginBlockSource[] {
  if (!source) return []
  const text = clean(source)
  const lines = text.split('\n')
  const found: PluginBlockSource[] = []
  for (const token of md.parse(text, { options: { words: NO_WORDS } } satisfies Env)) {
    if (token.type !== 'fence') continue
    const name = languageOf(token.info)
    if (!name || !plugins(name)) continue
    // The closing fence, when there is one, is the last line the token covers.
    const last = lines[(token.map?.[1] ?? 0) - 1] ?? ''
    const closed = (token.map?.[1] ?? 0) - (token.map?.[0] ?? 0) > 1 && last.includes(token.markup)
    found.push({ name, text: token.content.replace(/\n$/, ''), closed })
  }
  return found
}

const NO_WORDS: MarkdownWords = { copy: '', wrap: '', table: '', code: '' }
