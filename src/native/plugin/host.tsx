/** @jsxRuntime automatic */
// Chat plugins on the phone (#595, #983): what the frames of a chat ask of the app — which plugin
// draws which block, the plugin's view, the three things a plugin may do through the app, and the
// web view itself: this package draws no web content, the app does. Without a provider every
// block stays code.
import { createContext, useContext, type ComponentType, type ReactNode } from 'react'
import type { PageFonts } from '../../shared/plugin-frame/index.ts'

export interface NativePluginRef {
  id: string
  /** Changes when the plugin's files change: a view read before is good until then. */
  version: string
  /** The plugin's name for a person. */
  name: string
  /** How tall its visual usually is, dp: the frame waits at this height, so the chat does not jump. */
  height?: number
}

/**
 * The app's web view for one frame. It shows `html` as a page of its own — no address, no
 * network, nothing it may navigate to — at `height`, hands every message of the page to
 * `onMessage` as it came, and gives `bind` the way to put a JSON message into the page
 * (`window.__buffReceive(json)`); `bind(null)` when it goes away.
 */
export interface NativePluginFrameViewProps {
  html: string
  /** The content's height, dp. */
  height: number
  /** The content is taller than the frame: it scrolls inside. Otherwise the chat scrolls. */
  scrolls: boolean
  title: string
  onMessage: (raw: string) => void
  bind: (post: ((json: string) => void) | null) => void
}

export interface NativePluginsHost {
  /** The plugin that draws a block, by the block's name; only enabled plugins are here. */
  blocks: Readonly<Record<string, NativePluginRef>>
  /** The plugin's view as it lies on the machine. */
  view: (plugin: NativePluginRef) => Promise<string>
  /** Send a message into the open chat as the person. */
  sendMessage: (text: string, from: NativePluginRef) => void | Promise<void>
  /** What the model should know with the person's next message, per frame; `undefined` clears it. */
  setContext?: (key: string, text: string | undefined, from: NativePluginRef) => void
  /**
   * Why the block of a frame (`key`) could not be drawn, in the plugin's own words: the model hears
   * it with the person's next message (#1271). `undefined` — it is drawn after all.
   */
  setFailure?: (key: string, error: string | undefined, from: NativePluginRef) => void
  /** Open an address outside the app; `false` — the person declined. */
  openLink?: (url: string) => boolean | Promise<boolean>
  /** The app's faces as data, for a page that can fetch nothing. */
  fonts?: () => Promise<PageFonts>
  Frame: ComponentType<NativePluginFrameViewProps>
}

const Host = createContext<NativePluginsHost | null>(null)

export function NativePluginsProvider({
  host,
  children,
}: {
  host: NativePluginsHost | null
  children: ReactNode
}) {
  return <Host.Provider value={host}>{children}</Host.Provider>
}

/** The app's plugins; null where the app gives none. */
export function useNativePlugins(): NativePluginsHost | null {
  return useContext(Host)
}
