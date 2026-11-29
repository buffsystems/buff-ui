/** @jsxRuntime automatic */
import { useEffect, useMemo, useRef, useState } from 'react'
import { View } from 'react-native'
import {
  createPluginHost,
  hostContext,
  pluginPage,
  type PageFonts,
  type PluginBlock,
} from '../../shared/plugin-frame/index.ts'
import type { Palette } from '../../tokens/tokens.ts'
import { CodeBlock } from '../Code.tsx'
import { useOwnChange } from '../follow-end.ts'
import { Text } from '../Text.tsx'
import { useLocale, useT, useTheme } from '../theme.tsx'
import type { NativePluginRef, NativePluginsHost } from './host.tsx'

/** The tallest a frame grows, dp; taller content scrolls inside it. */
const MAX_HEIGHT = 640
/** What a frame stands at before the plugin says its height. */
const FIRST_HEIGHT = 160

/** What plugins kept with `buff.setState`, by frame key: a frame rebuilt on scroll gets it back. */
const kept = new Map<string, unknown>()

/**
 * A chat plugin's view in place of its code block, on the phone (#595). The page is the same one
 * the web gets — no network, the design system as variables, the bridge — shown by the app's web
 * view; the theme's colours are the ones the app paints with now. A plugin that fails gives way
 * to the code.
 */
export function NativePluginFrame({
  plugin,
  block,
  host,
  frameKey,
  onRendered,
  onProblem,
  onFailure,
}: {
  plugin: NativePluginRef
  block: PluginBlock
  host: NativePluginsHost
  /** Names this frame among the chat's frames: kept state and the quiet context go by it. */
  frameKey?: string
  /** The plugin drew a whole block without an error; `height` — its content's, dp. */
  onRendered?: (height?: number) => void
  /** Something went wrong in the page that did not stop it: a console error, a file not loaded. */
  onProblem?: (message: string) => void
  /** The plugin failed or its view did not load. */
  onFailure?: (detail: string) => void
}) {
  const t = useT()
  const theme = useTheme()
  const locale = useLocale()
  const palette: Palette = theme.colors
  const [view, setView] = useState<{ html: string; fonts: PageFonts }>()
  const waiting = plugin.height ?? FIRST_HEIGHT
  const [height, setHeight] = useState(waiting)
  // A failure belongs to the text it happened on; a view that did not load has none (see the web's).
  const [failure, setFailure] = useState<{ detail: string; text?: string }>()
  const post = useRef<((json: string) => void) | null>(null)
  const drawn = useRef(false)
  const own = useOwnChange()
  // The page is built once per view: a new theme or block reaches it by the protocol.
  const first = useRef({ palette, locale })
  const live = useRef({
    block,
    palette,
    locale,
    host,
    plugin,
    frameKey,
    fonts: view?.fonts,
    onRendered,
    onProblem,
    onFailure,
    own,
  })
  live.current = {
    block,
    palette,
    locale,
    host,
    plugin,
    frameKey,
    fonts: view?.fonts,
    onRendered,
    onProblem,
    onFailure,
    own,
  }
  // A late error may be of a text the answer has gone past: the first error of a text builds the
  // frame again on the text as it is now; a second one on the same text is final (see the web's).
  const [attempt, setAttempt] = useState(0)
  const retried = useRef(new Set<string>())
  const fail = (detail: string, text?: string) => {
    drawn.current = false
    if (text !== undefined && !retried.current.has(text)) {
      retried.current.add(text)
      setAttempt((n) => n + 1)
      return
    }
    setFailure({ detail, ...(text === undefined ? {} : { text }) })
    live.current.onFailure?.(detail)
  }
  const failed =
    failure && (failure.text === undefined || failure.text === block.text)
      ? failure.detail
      : undefined

  useEffect(() => {
    let current = true
    setView(undefined)
    setFailure(undefined)
    Promise.all([
      host.view(plugin),
      host.fonts ? host.fonts().catch((): PageFonts => ({})) : Promise.resolve<PageFonts>({}),
    ]).then(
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

  const controller = useMemo(
    () =>
      createPluginHost({
        post: (message) => post.current?.(JSON.stringify(message)),
        context: () =>
          hostContext({
            palette: live.current.palette,
            locale: live.current.locale,
            ...(live.current.fonts ? { fonts: live.current.fonts } : {}),
            ...(live.current.frameKey ? { state: kept.get(live.current.frameKey) } : {}),
          }),
        block: () => live.current.block,
        // A frame that is mounted is in the open chat: the list keeps only what is near the screen.
        active: () => post.current !== null,
        // Until the plugin has drawn, the frame keeps its waiting height: a page still loading
        // reports a few pixels, and the chat would jump.
        onHeight: (dp) => {
          // A whole block that has been drawn changes its height only by the person's doing (a
          // table opened under a chart): the chat stays where it is and nothing «new» is announced.
          if (drawn.current && live.current.block.complete) live.current.own()
          setHeight(Math.min(Math.max(dp, drawn.current ? 1 : waiting), MAX_HEIGHT))
        },
        onRendered: (dp) => {
          drawn.current = true
          if (dp) setHeight(Math.min(Math.max(dp, 1), MAX_HEIGHT))
          live.current.onRendered?.(dp)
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

  useEffect(() => controller.blockChanged(), [controller, block.text, block.complete])
  useEffect(() => controller.contextChanged(), [controller, palette, locale])

  if (failed !== undefined)
    return (
      <View style={{ gap: theme.space(1.5) }}>
        <Text variant="caption" tone="muted">
          {t('plugin.failed', { name: plugin.name })}
        </Text>
        <CodeBlock code={block.text} language={block.name} />
      </View>
    )
  if (page === undefined)
    return (
      <View
        accessibilityState={{ busy: true }}
        style={{
          height: waiting,
          borderRadius: theme.radius.md,
          backgroundColor: theme.colors.muted,
        }}
      />
    )
  const Frame = host.Frame
  return (
    <Frame
      key={attempt}
      html={page}
      height={height}
      title={plugin.name}
      onMessage={controller.receive}
      bind={(next) => {
        post.current = next
      }}
    />
  )
}
