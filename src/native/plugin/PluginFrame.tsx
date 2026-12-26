/** @jsxRuntime automatic */
import { useEffect, useMemo, useRef, useState } from 'react'
import { View } from 'react-native'
import {
  createPluginHost,
  EMPTY_HEIGHT,
  MAX_HEIGHT,
  hostContext,
  pluginPage,
  type PageFonts,
  type PluginBlock,
} from '../../shared/plugin-frame/index.ts'
import type { Palette } from '../../tokens/tokens.ts'
import { CodeBlock } from '../Code.tsx'
import { useOwnChange } from '../follow-end.ts'
import { Spinner } from '../Spinner.tsx'
import { Text } from '../Text.tsx'
import { useLocale, useT, useTheme } from '../theme.tsx'
import type { NativePluginRef, NativePluginsHost } from './host.tsx'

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
  const [scrolls, setScrolls] = useState(false)
  // A failure belongs to the text it happened on; a view that did not load has none (see the web's).
  const [failure, setFailure] = useState<{ detail: string; text?: string }>()
  const post = useRef<((json: string) => void) | null>(null)
  const drawn = useRef(false)
  // Something of the block is on screen; until then the frame's place says it is being prepared.
  const [seen, setSeen] = useState(false)
  /** The model was told that this frame failed. */
  const reported = useRef(false)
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
          if (dp > EMPTY_HEIGHT) setSeen(true)
          setScrolls(dp > MAX_HEIGHT)
          setHeight(Math.min(Math.max(dp, drawn.current ? 1 : waiting), MAX_HEIGHT))
        },
        onRendered: (dp) => {
          drawn.current = true
          setSeen(true)
          if (dp) {
            setScrolls(dp > MAX_HEIGHT)
            setHeight(Math.min(Math.max(dp, 1), MAX_HEIGHT))
          }
          const key = live.current.frameKey
          if (key && reported.current && live.current.block.complete) {
            reported.current = false
            live.current.host.setFailure?.(key, undefined, live.current.plugin)
          }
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
  const Frame = host.Frame
  return (
    <View style={{ gap: theme.space(1.5) }}>
      {/* A press on an unfinished visual would be lost: its scripts run once it is whole. */}
      <View
        style={{
          pointerEvents: block.complete ? 'auto' : 'none',
          ...(seen ? {} : { minHeight: waiting }),
        }}
      >
        {page !== undefined && (
          <Frame
            key={attempt}
            html={page}
            height={height}
            scrolls={scrolls}
            title={plugin.name}
            onMessage={controller.receive}
            bind={(next) => {
              post.current = next
            }}
          />
        )}
        {!seen && (
          <View
            testID="plugin-waiting"
            accessibilityState={{ busy: true }}
            style={{
              position: 'absolute',
              inset: 0,
              alignItems: 'center',
              justifyContent: 'center',
              gap: theme.space(2),
              borderRadius: theme.radius.md,
              borderWidth: 1,
              borderColor: theme.colors.borderStrong,
              backgroundColor: theme.colors.muted,
            }}
          >
            <Spinner />
            <Text variant="caption" tone="muted">
              {t('plugin.preparing')}
            </Text>
          </View>
        )}
      </View>
      {seen && !block.complete && (
        <View
          testID="plugin-writing"
          style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space(1.5) }}
        >
          <Spinner />
          <Text variant="caption" tone="muted">
            {t('plugin.writing')}
          </Text>
        </View>
      )}
    </View>
  )
}
