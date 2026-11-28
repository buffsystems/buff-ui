/*
  Chat plugins (#595, #980): what a plugin's page and the client around it say to each other.
  JSON-RPC 2.0 over the frame's message channel; names and shapes follow MCP Apps (2026-01-26)
  where it has them, `buff/…` where it does not. One contract for the window, the web client
  and the phone: only the transport under it differs.
*/

export const PROTOCOL_VERSION = '2026-01-26'

export const METHOD = {
  /** Plugin → client, request: the first word; the answer carries the host context. */
  initialize: 'ui/initialize',
  /** Plugin → client: ready for the block. */
  initialized: 'ui/notifications/initialized',
  /** Plugin → client: the content's height changed. */
  size: 'ui/notifications/size-changed',
  /** Plugin → client, request: send a message into the chat in the person's name. */
  message: 'ui/message',
  /** Plugin → client, request: what the model should know with the person's next message. */
  context: 'ui/update-model-context',
  /** Plugin → client, request: open an address outside the app. */
  link: 'ui/open-link',
  /** Client → plugin: theme, language or variables changed. */
  hostChanged: 'ui/notifications/host-context-changed',
  /** Client → plugin: the block's text, whole or as far as the answer has got. */
  block: 'buff/notifications/block',
  /** Plugin → client: a complete block was drawn without an error. */
  rendered: 'buff/notifications/rendered',
  /** Plugin → client: the plugin failed. */
  error: 'buff/notifications/error',
  /**
   * Plugin → client: something went wrong that did not stop the plugin — a console error, a
   * file that did not load, a blocked request (#991). A test counts these as failures.
   */
  problem: 'buff/notifications/problem',
  /** Plugin → client: what to give back if the frame is built again (a scrolled-away answer). */
  state: 'buff/notifications/state',
} as const

/** Bounds of what a plugin may hand to the client. */
export const LIMITS = {
  messageChars: 4000,
  contextChars: 8000,
  stateChars: 64 * 1024,
  errorChars: 2000,
  /** Problems one page tells about; past these it falls silent. */
  problems: 20,
}

export type Theme = 'light' | 'dark'

export type HostContext = {
  /**
   * Whether the painted theme is a light or a dark one — for the browser's own controls. The
   * app may have any number of themes: a plugin paints with the variables, never by this.
   */
  theme: Theme
  locale: string
  /** The design system for the page: CSS custom properties, names without values' units changed. */
  styles: { variables: Record<string, string> }
  /** What the plugin kept with `buff.setState` before the frame was rebuilt. */
  state?: unknown
}

export type Block = {
  /** The language of the code block: the plugin's block name. */
  name: string
  text: string
  /** False while the answer is still being written: the text may stop mid-line. */
  complete: boolean
}

export type Json = Record<string, unknown>

/** A message from the plugin, as the client understands it; anything else is dropped. */
export type FromPlugin =
  | { kind: 'request'; id: number | string; method: string; params: Json }
  | { kind: 'notification'; method: string; params: Json }

const isRecord = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** Reads what arrived from a frame: an object (iframe) or its JSON text (a phone's web view). */
export function readPluginMessage(raw: unknown): FromPlugin | undefined {
  const value = typeof raw === 'string' ? parse(raw) : raw
  if (!isRecord(value) || value.jsonrpc !== '2.0' || typeof value.method !== 'string')
    return undefined
  const params = isRecord(value.params) ? value.params : {}
  if (typeof value.id === 'number' || typeof value.id === 'string')
    return { kind: 'request', id: value.id, method: value.method, params }
  return { kind: 'notification', method: value.method, params }
}

function parse(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

/** The text of a `{type:'text', text}` content, alone or first in a list. */
export function textOf(content: unknown): string | undefined {
  const first = Array.isArray(content) ? content[0] : content
  return isRecord(first) && first.type === 'text' && typeof first.text === 'string'
    ? first.text
    : undefined
}
