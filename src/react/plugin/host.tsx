/** @jsxRuntime automatic */
// Chat plugins (#595): what the frames of a chat ask of the app that shows them — which plugin
// draws which block, the plugin's view, and the three things a plugin may do through the app.
// The web client and the desktop window each give their own; without a provider every block
// stays code.
import { createContext, useContext, type ReactNode } from 'react'

export interface ChatPluginRef {
  id: string
  /** Changes when the plugin's files change: a cached view is good until then. */
  version: string
  /** The plugin's name for a person. */
  name: string
  /** How tall its visual usually is, px: the frame waits at this height, so the chat does not jump. */
  height?: number
}

export interface ChatPluginsHost {
  /** The plugin that draws a block, by the block's name; only enabled plugins are here. */
  blocks: Readonly<Record<string, ChatPluginRef>>
  /** The plugin's view as it lies on the machine. */
  view: (plugin: ChatPluginRef) => Promise<string>
  /**
   * Where the app serves `FRAME_SHELL`, when its own policy forbids inline scripts (#1284): the
   * frames open there. By default a frame's page is written into the app's.
   */
  frameUrl?: string
  /** The plugin's language tag (`ru`, `en`). */
  locale: string
  /** Send a message into the open chat as the person. */
  sendMessage: (text: string, from: ChatPluginRef) => void | Promise<void>
  /**
   * What the model should know with the person's next message, per frame (`key`);
   * `undefined` clears it.
   */
  setContext?: (key: string, text: string | undefined, from: ChatPluginRef) => void
  /**
   * Why the block of a frame (`key`) could not be drawn, in the plugin's own words: the model hears
   * it with the person's next message (#1271). `undefined` — it is drawn after all.
   */
  setFailure?: (key: string, error: string | undefined, from: ChatPluginRef) => void
  /** Open an address outside the app; `false` — the person declined. */
  openLink?: (url: string) => boolean | Promise<boolean>
}

const Host = createContext<ChatPluginsHost | null>(null)

export function ChatPluginsProvider({
  host,
  children,
}: {
  host: ChatPluginsHost | null
  children: ReactNode
}) {
  return <Host.Provider value={host}>{children}</Host.Provider>
}

/** The app's plugins; null where the app gives none. */
export function useChatPlugins(): ChatPluginsHost | null {
  return useContext(Host)
}
