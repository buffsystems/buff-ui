/** @jsxRuntime automatic */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  createPluginHost,
  EMPTY_HEIGHT,
  MAX_HEIGHT,
  hostContext,
  pluginPage,
  schemeOf,
  SHELL_READY,
  type PageFonts,
  type PluginBlock,
} from '../../shared/plugin-frame/index.ts'
import { OWN_CHANGE_EVENT } from '../own-change.ts'
import { cssVarName } from '../../tokens/css.ts'
import { tokens, type ColorToken, type Palette } from '../../tokens/tokens.ts'
import { codeBlockHtml, type MarkdownWords } from '../markdown-html.ts'
import { WorkingMark } from '../WorkingMark.tsx'
import { useWords } from '../words.ts'
import { pageFonts } from './fonts.ts'
import type { ChatPluginRef, ChatPluginsHost } from './host.tsx'

/** What a frame stands at before the plugin says its height. */
const FIRST_HEIGHT = 160

/** What plugins kept with `buff.setState`, by frame key: a frame rebuilt on scroll gets it back. */
const kept = new Map<string, unknown>()

/**
 * The palette of the theme the page paints now, read from the page itself: the design system's
 * custom properties as they are computed on <html>. So a frame follows whatever theme the app
 * has — light, dark or one added later — without knowing their names. Where a property is not
 * set (a page without the stylesheet), the token of the light or dark palette stands in.
 */
export function paintedPalette(): Palette {
  const root = document.documentElement
  const computed = getComputedStyle(root)
  const base = tokens[root.classList.contains('dark') ? 'dark' : 'light']
  return Object.fromEntries(
    (Object.keys(base) as ColorToken[]).map((token) => [
      token,
      computed.getPropertyValue(`--${cssVarName(token)}`).trim() || base[token],
    ]),
  ) as Palette
}

const samePalette = (a: Palette, b: Palette) =>
  (Object.keys(a) as ColorToken[]).every((token) => a[token] === b[token])

/** The painted palette, read again whenever <html> changes its class, theme mark or style. */
function usePaintedPalette(): Palette {
  const [palette, setPalette] = useState<Palette>(paintedPalette)
  useEffect(() => {
    const read = () =>
      setPalette((before) => {
        const now = paintedPalette()
        return samePalette(before, now) ? before : now
      })
    const observer = new MutationObserver(read)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'style', 'data-theme'],
    })
    return () => observer.disconnect()
  }, [])
  return palette
}

function onScreen(frame: HTMLIFrameElement | null): boolean {
  if (!frame?.isConnected || document.visibilityState !== 'visible') return false
  const box = frame.getBoundingClientRect()
  return box.bottom > 0 && box.top < window.innerHeight && box.width > 0
}

export interface PluginFrameProps {
  plugin: ChatPluginRef
  block: PluginBlock
  host: ChatPluginsHost
  /** Names this frame among the chat's frames: kept state and the quiet context go by it. */
  frameKey?: string
  /** The plugin drew a whole block without an error; `height` — its content's, CSS px. */
  onRendered?: (height?: number) => void
  /** Something went wrong in the page that did not stop it: a console error, a file not loaded. */
  onProblem?: (message: string) => void
  /** The plugin failed or its view did not load; `detail` is the reason as the plugin gave it. */
  onFailure?: (detail: string) => void
  /** What stands in place of a failed plugin; by default the block as code under a note. */
  failure?: (detail: string) => ReactNode
}

/**
 * A chat plugin's view in place of its code block (#595). The view runs in a frame that cannot
 * reach the app or the network: an opaque origin, a no-source policy, and only the protocol of
 * `@buff/ui/plugin-frame` between it and the chat. A plugin that fails gives way to the code.
 *
 * One thing only the app's page can close: a frame may still take ITSELF to another address.
 * The app's own Content-Security-Policy must not let it — `frame-src` without web addresses
 * (`scripts/plugin-frame-check.ts` proves both halves in a browser).
 */
export function PluginFrame({
  plugin,
  block,
  host,
  frameKey,
  onRendered,
  onProblem,
  onFailure,
  failure: failureView,
}: PluginFrameProps) {
  const w = useWords()
  const palette = usePaintedPalette()
  const frame = useRef<HTMLIFrameElement>(null)
  const [view, setView] = useState<{ html: string; fonts: PageFonts }>()
  const waitingHeight = plugin.height ?? FIRST_HEIGHT
  const [height, setHeight] = useState(waitingHeight)
  // A failure belongs to the text it happened on (a script run half-written while the answer
  // seemed done): once the block's text goes on, the frame tries again. A view that did not load
  // has no text — it stays failed.
  const [failure, setFailure] = useState<{ detail: string; text?: string }>()
  // The frame's page is built once per view: a new theme or block reaches it by the protocol.
  const first = useRef({ palette, locale: host.locale })
  const live = useRef({
    waitingHeight,
    block,
    palette,
    host,
    plugin,
    frameKey,
    onRendered,
    onProblem,
    onFailure,
    fonts: view?.fonts,
  })
  live.current = {
    waitingHeight,
    block,
    palette,
    host,
    plugin,
    frameKey,
    onRendered,
    onProblem,
    onFailure,
    fonts: view?.fonts,
  }
  const drawn = useRef(false)
  // Something of the block is on screen; until then the frame's place says it is being prepared.
  const [seen, setSeen] = useState(false)
  /** The model was told that this frame failed. */
  const reported = useRef(false)
  // The frame's error may come late — from a text the answer has gone past (a script run on a
  // half-written block). The first error of a text builds the frame again on the text as it is now;
  // a second one on the same text is the plugin's own failure.
  const [attempt, setAttempt] = useState(0)
  const retried = useRef(new Set<string>())
  const fail = (detail: string, text?: string) => {
    drawn.current = false
    setSeen(false)
    if (text !== undefined && !retried.current.has(text)) {
      retried.current.add(text)
      setAttempt((n) => n + 1)
      return
    }
    setFailure({ detail, ...(text === undefined ? {} : { text }) })
  }
  const failed =
    failure && (failure.text === undefined || failure.text === block.text)
      ? failure.detail
      : undefined
  // What the model wrote failed — not a view that did not load, which is not its doing.
  const byText = failure?.text !== undefined
  // A failure of a text is final once the block is finished, also when its script failed before.
  const final = byText && !block.complete ? undefined : failed
  useEffect(() => {
    if (final === undefined) return
    const { frameKey: key, host, plugin, onFailure } = live.current
    // The model first: the app may take the whole frame away on `onFailure`.
    if (byText && key) {
      reported.current = true
      host.setFailure?.(key, final, plugin)
    }
    onFailure?.(final)
  }, [final, byText])

  useEffect(() => {
    let current = true
    setView(undefined)
    setFailure(undefined)
    // The page's fonts come with the view: a frame is built once, with its faces inside.
    Promise.all([host.view(plugin), pageFonts().catch((): PageFonts => ({}))]).then(
      ([html, fonts]) => current && setView({ html, fonts }),
      (error: unknown) => current && fail(error instanceof Error ? error.message : String(error)),
    )
    return () => {
      current = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new version is a new view
  }, [plugin.id, plugin.version])

  const page = useMemo(
    () =>
      view === undefined
        ? undefined
        : pluginPage({ view: view.html, fonts: view.fonts, ...first.current }),
    [view],
  )

  const written = useRef(page)
  written.current = page

  const controller = useMemo(
    () =>
      createPluginHost({
        post: (message) => frame.current?.contentWindow?.postMessage(message, '*'),
        context: () =>
          hostContext({
            palette: live.current.palette,
            ...(live.current.fonts ? { fonts: live.current.fonts } : {}),
            locale: live.current.host.locale,
            ...(live.current.frameKey ? { state: kept.get(live.current.frameKey) } : {}),
          }),
        block: () => live.current.block,
        active: () => onScreen(frame.current),
        // Until the plugin has drawn, the frame keeps its waiting height: a page that is still
        // loading reports a few pixels, and the chat would jump down and up again.
        onHeight: (px) => {
          // A whole block that has been drawn changes its height only by the person's doing (a
          // table opened under a chart). A click inside the frame is not seen by the page, so the
          // frame says it itself: the chat keeps its place and announces nothing «new».
          if (drawn.current && live.current.block.complete)
            frame.current?.dispatchEvent(new CustomEvent(OWN_CHANGE_EVENT, { bubbles: true }))
          if (px > EMPTY_HEIGHT) setSeen(true)
          setHeight(
            Math.min(Math.max(px, drawn.current ? 1 : live.current.waitingHeight), MAX_HEIGHT),
          )
        },
        onRendered: (px) => {
          drawn.current = true
          setSeen(true)
          const key = live.current.frameKey
          if (key && reported.current && live.current.block.complete) {
            reported.current = false
            live.current.host.setFailure?.(key, undefined, live.current.plugin)
          }
          if (px) setHeight(Math.min(Math.max(px, 1), MAX_HEIGHT))
          live.current.onRendered?.(px)
        },
        onError: (detail) => fail(detail, live.current.block.text),
        onProblem: (message) => live.current.onProblem?.(message),
        onMessage: (text) => live.current.host.sendMessage(text, live.current.plugin),
        onContext: (text) => {
          const key = live.current.frameKey
          if (key) live.current.host.setContext?.(key, text, live.current.plugin)
        },
        ...(host.openLink ? { onLink: (url: string) => live.current.host.openLink!(url) } : {}),
        onState: (state) => {
          if (live.current.frameKey) kept.set(live.current.frameKey, state)
        },
      }),
    // One for the frame's life: it reads everything through `live`, and a page that loads again
    // simply introduces itself again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  useEffect(() => {
    const listen = (event: MessageEvent) => {
      const from = frame.current?.contentWindow
      if (!event.source || !from || event.source !== from) return
      if (event.data?.type === SHELL_READY) from.postMessage({ page: written.current }, '*')
      else controller.receive(event.data)
    }
    window.addEventListener('message', listen)
    return () => window.removeEventListener('message', listen)
  }, [controller])

  useEffect(() => controller.blockChanged(), [controller, block.text, block.complete])
  useEffect(() => controller.contextChanged(), [controller, palette, host.locale])

  if (failed !== undefined && failureView) return <>{failureView(failed)}</>
  if (failed !== undefined)
    return (
      <PluginFallback
        block={block}
        note={w.pluginFailed.replace('{name}', plugin.name)}
        detail={failed}
      />
    )
  return (
    <>
      <div className="ui-plugin__stage" style={seen ? undefined : { minHeight: waitingHeight }}>
        {page !== undefined && (
          <iframe
            key={attempt}
            ref={frame}
            className="ui-plugin__frame"
            title={plugin.name}
            {...(host.frameUrl ? { src: host.frameUrl } : { srcDoc: page })}
            sandbox="allow-scripts"
            referrerPolicy="no-referrer"
            style={{
              height,
              // The same scheme as the page inside: a frame whose scheme differs from its page's gets
              // an opaque backdrop from the browser, and a plugin is drawn on the chat's own surface.
              colorScheme: schemeOf(palette),
              // A press on an unfinished visual would be lost: its scripts run once it is whole.
              ...(block.complete ? {} : { pointerEvents: 'none' as const }),
            }}
          />
        )}
        {!seen && (
          <div className="ui-plugin__wait" role="status" aria-busy="true">
            <WorkingMark size={20} />
            <span>{w.pluginPreparing}</span>
          </div>
        )}
      </div>
      {seen && !block.complete && (
        <div className="ui-plugin__writing" role="status">
          <WorkingMark size={16} />
          <span>{w.pluginWriting}</span>
        </div>
      )}
    </>
  )
}

/** The block as plain code, with a line saying why the plugin did not draw it. */
function PluginFallback({
  block,
  note,
  detail,
}: {
  block: PluginBlock
  note: string
  detail: string
}) {
  const w = useWords()
  const words: MarkdownWords = { copy: w.copy, wrap: w.wrapLines, table: w.table, code: w.code }
  return (
    <>
      <p className="ui-plugin__note" title={detail}>
        {note}
      </p>
      <div dangerouslySetInnerHTML={{ __html: codeBlockHtml(block.name, block.text, words) }} />
    </>
  )
}
