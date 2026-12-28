/** @jsxRuntime automatic */
import { useEffect, useRef, useState, type ClipboardEvent, type MouseEvent } from 'react'
import { createPortal } from 'react-dom'
import morphdom from 'morphdom'
import { cx } from './cx.ts'
import { markdownHtml, pluginBlocks, type PluginBlockSource } from './markdown-html.ts'
import { selectedSource } from './math-copy.ts'
import { loadedMath, loadMath } from './math-katex.ts'
import { useChatPlugins } from './plugin/host.tsx'
import { PluginFrame } from './plugin/PluginFrame.tsx'
import { useFileFacts } from './markdown-files.ts'
import { useWords } from './words.ts'
import { withClosedTail } from '../shared/open-tail.ts'

export interface MarkdownProps {
  /** The Markdown text; raw HTML in it is shown as text. */
  source: string
  /** `message` — an answer in a chat (the reading size); `note` — compact. */
  size?: 'message' | 'note'
  /** Where a file path in backticks leads; null — not a path of this app. */
  pathHref?: (path: string) => string | null
  /** A plain press on such a path: open it in place (the link itself stays for a new tab). */
  onPath?: (path: string) => void
  /** The text is still being written: a code block left open at its end is not whole yet. */
  streaming?: boolean
  /**
   * Names this text among the chat's texts (a message's id): what a chat plugin keeps for its
   * frame goes by it.
   */
  textKey?: string
  /** `false` — formulas are not drawn (#1038): the person's own message is shown as typed. */
  math?: boolean
  /**
   * Which of these paths are files that are there (#1048): only those are links — a path to no
   * file is plain text, never a press that fails. Absent — every path `pathHref` knows is a link.
   */
  pathExists?: (paths: string[]) => Promise<ReadonlySet<string>>
  /** Reads a picture the text names by path (#1047); absent — pictures are not drawn. */
  readImage?: (path: string) => Promise<Blob>
  /** The numbers of the attachments the message holds (#1146): their marks are presses. */
  marks?: ReadonlySet<number>
  /** A press on mark `n`: the host opens that attachment. */
  onMark?: (n: number) => void
  className?: string
}

/** A slot a chat plugin draws into, with the block that goes there. */
interface PluginSlot {
  el: HTMLElement
  n: number
  block: PluginBlockSource
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

/**
 * Markdown of an answer (#969). A code block carries a header — its language, a line-wrap
 * toggle and «copy»; a wide table scrolls inside its own box; a path the app knows is a link.
 * A streamed text is morphed in place, so a selection, a wrapped block or the scroll inside a
 * table survive the next chunk. A formula (#1029) is drawn by KaTeX, fetched with the first one;
 * until then, and when it cannot be read, its source stands whole — and a copy takes the source.
 */
export function Markdown({
  source,
  size = 'message',
  pathHref,
  onPath,
  streaming = false,
  textKey,
  math: draws = true,
  pathExists,
  readImage,
  marks,
  onMark,
  className,
}: MarkdownProps) {
  const ref = useRef<HTMLDivElement>(null)
  const w = useWords()
  const words = { copy: w.copy, wrap: w.wrapLines, table: w.table, code: w.code }
  const copy = words.copy
  const hrefOf = useRef(pathHref)
  hrefOf.current = pathHref
  const files = useFileFacts(pathExists, readImage)
  const plugins = useChatPlugins()
  const [slots, setSlots] = useState<PluginSlot[]>([])
  const [math, setMath] = useState(loadedMath)
  // Which blocks plugins draw: a change of this set, not of the app's object, redraws the text.
  const drawn = plugins ? Object.keys(plugins.blocks).sort().join(' ') : ''
  const held = marks ? [...marks].sort((a, b) => a - b).join(' ') : ''

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const isPlugin = (name: string) => Boolean(plugins && Object.hasOwn(plugins.blocks, name))
    const href = hrefOf.current
    const html = markdownHtml(streaming ? withClosedTail(source) : source, {
      words: { copy: words.copy, wrap: words.wrap, table: words.table, code: words.code },
      ...(href ? { pathHref: files.gate(href) } : {}),
      ...(files.reads ? { picture: files.picture } : {}),
      ...(drawn ? { plugins: isPlugin } : {}),
      ...(draws ? (math ? { math } : {}) : { typed: true }),
      ...(marks?.size ? { marks } : {}),
    })
    // The first formula brings the renderer; the text is drawn again once it is here.
    if (!math && html.includes('data-md-math'))
      void loadMath().then(
        (loaded) => setMath(() => loaded),
        () => undefined,
      )
    // The slots as they stand in the page after this render, each with its block.
    const place = () => {
      if (!drawn) return setSlots((before) => (before.length ? [] : before))
      const blocks = pluginBlocks(source, isPlugin)
      setSlots(
        [...el.querySelectorAll<HTMLElement>('[data-md-plugin]')].flatMap((slot) => {
          const n = Number(slot.dataset.mdPluginN)
          const block = blocks[n]
          return block ? [{ el: slot, n, block }] : []
        }),
      )
    }
    if (!el.hasChildNodes()) {
      el.innerHTML = html
      files.ask()
      return place()
    }
    const next = el.cloneNode(false) as HTMLDivElement
    next.innerHTML = html
    morphdom(el, next, {
      childrenOnly: true,
      // What the reader did to a block stays: its wrap, and «copied» until its timer ends.
      onBeforeElUpdated(fromEl, toEl) {
        const from = fromEl as HTMLElement
        const to = toEl as HTMLElement
        // A plugin's slot holds a live frame: the same slot is left as it is.
        if (from.dataset.mdPlugin !== undefined)
          return (
            from.dataset.mdPlugin !== to.dataset.mdPlugin ||
            from.dataset.mdPluginN !== to.dataset.mdPluginN
          )
        if (from.dataset.wrap) to.dataset.wrap = from.dataset.wrap
        if (from.dataset.mdAction === 'wrap')
          to.setAttribute('aria-pressed', from.getAttribute('aria-pressed') ?? 'false')
        if (from.dataset.copied) {
          to.dataset.copied = 'true'
          to.textContent = from.textContent
        }
        return true
      },
    })
    place()
    files.ask()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `drawn` stands for `plugins`, `held` for `marks`
  }, [
    source,
    streaming,
    drawn,
    math,
    draws,
    held,
    words.copy,
    words.wrap,
    words.table,
    words.code,
    files.version,
  ])

  const copyOut = (e: ClipboardEvent<HTMLDivElement>) => {
    const text = ref.current ? selectedSource(ref.current) : null
    if (text === null) return
    e.clipboardData.setData('text/plain', text)
    e.preventDefault()
  }

  const click = (e: MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement
    // A link to a heading of the same text (#1001) scrolls to it.
    const anchor = target.closest<HTMLAnchorElement>('a[data-md-anchor]')
    if (anchor) {
      e.preventDefault()
      const name = anchor.dataset.mdAnchor ?? ''
      const heading = [
        ...(ref.current?.querySelectorAll<HTMLElement>('[data-md-heading]') ?? []),
      ].find((h) => h.dataset.mdHeading === name)
      heading?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      return
    }
    const mark = target.closest<HTMLButtonElement>('[data-md-mark]')
    if (mark) return onMark?.(Number(mark.dataset.mdMark))
    const button = target.closest<HTMLButtonElement>('[data-md-action]')
    if (button) {
      const block = button.closest<HTMLElement>('.ui-codeblock')
      if (!block) return
      if (button.dataset.mdAction === 'wrap') {
        const on = block.dataset.wrap !== 'true'
        block.dataset.wrap = String(on)
        button.setAttribute('aria-pressed', String(on))
        return
      }
      void copyText(block.querySelector('pre')?.textContent ?? '').then((ok) => {
        if (!ok) return
        button.dataset.copied = 'true'
        button.textContent = w.copied
        setTimeout(() => {
          delete button.dataset.copied
          button.textContent = copy
        }, 2000)
      })
      return
    }
    const link = target.closest<HTMLAnchorElement>('a[data-md-path]')
    // A new tab or window is the link's own business.
    if (!link || !onPath || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
    e.preventDefault()
    onPath(link.dataset.mdPath ?? '')
  }

  return (
    <>
      <div
        ref={ref}
        className={cx(
          'ui-prose',
          size === 'message' ? 'ui-prose--message' : 'ui-prose--chat',
          className,
        )}
        onClick={click}
        onCopy={copyOut}
      />
      {plugins &&
        slots.map(({ el, n, block }) => {
          const plugin = plugins.blocks[block.name]
          if (!plugin || !el.isConnected) return null
          return createPortal(
            <PluginFrame
              plugin={plugin}
              host={plugins}
              block={{ name: block.name, text: block.text, complete: block.closed || !streaming }}
              {...(textKey ? { frameKey: `${textKey}:${n}` } : {})}
            />,
            el,
            `${block.name}:${n}`,
          )
        })}
    </>
  )
}
