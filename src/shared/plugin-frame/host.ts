/*
  The client's side of a plugin frame (#595, #980): answers the plugin's requests, hands it the
  block, and turns what it says into calls the app understands. No DOM and no React Native here
  — an iframe and a phone's web view both drive this through `receive` and `post`.
*/
import {
  LIMITS,
  METHOD,
  PROTOCOL_VERSION,
  readPluginMessage,
  textOf,
  type Block,
  type HostContext,
} from './protocol.ts'

export type PluginHostInput = {
  /** Sends a message to the plugin's page. */
  post: (message: Record<string, unknown>) => void
  /** Theme, language and kept state, read when the plugin asks. */
  context: () => HostContext
  /** The block as it is now. */
  block: () => Block
  /**
   * Whether the plugin may act for the person right now: its frame is on screen in the open
   * chat. A message from a frame nobody is looking at is refused.
   */
  active: () => boolean
  /** The content's height, CSS px. */
  onHeight?: (height: number) => void
  /** A complete block was drawn; `height` — the content's height then, CSS px. */
  onRendered?: (height?: number) => void
  /** The plugin failed; the client shows the block as code instead. */
  onError?: (message: string) => void
  /** Something went wrong that did not stop the plugin (a console error, a file not loaded). */
  onProblem?: (message: string) => void
  /** Send `text` into the chat as the person's message. A rejection is told to the plugin. */
  onMessage: (text: string) => void | Promise<void>
  /** What the model should know with the next message; `undefined` clears it. */
  onContext?: (text: string | undefined) => void
  /** Open an address outside the app; resolve `false` when the person declined. */
  onLink?: (url: string) => boolean | Promise<boolean>
  /** State to hand back when the frame is built again. */
  onState?: (state: unknown) => void
}

export type PluginHost = {
  /** What arrived from the frame, raw. */
  receive: (raw: unknown) => void
  /** The block changed (the answer grew or finished). */
  blockChanged: () => void
  /** Theme or language changed. */
  contextChanged: () => void
}

/**
 * The tallest a frame grows, px. A visual is shown whole and the chat scrolls past it (#1271): a box
 * that scrolls inside a scrolling chat hid its end. Only content past this scrolls in the frame.
 */
export const MAX_HEIGHT = 2400

/**
 * A frame whose content is no taller than this, px, shows the person nothing yet: an empty page,
 * or a block of which only the styles are written.
 */
export const EMPTY_HEIGHT = 8

const REFUSED = -32000
const UNKNOWN = -32601

export function createPluginHost(input: PluginHostInput): PluginHost {
  let ready = false

  const reply = (id: number | string, result: Record<string, unknown>) =>
    input.post({ jsonrpc: '2.0', id, result })
  const refuse = (id: number | string, message: string, code = REFUSED) =>
    input.post({ jsonrpc: '2.0', id, error: { code, message } })
  const notify = (method: string, params: unknown) => input.post({ jsonrpc: '2.0', method, params })
  const sendBlock = () => notify(METHOD.block, input.block())

  const settle = (id: number | string, work: () => unknown) => {
    Promise.resolve()
      .then(work)
      .then(
        (answer) => (answer === false ? refuse(id, 'The person declined.') : reply(id, {})),
        (error: unknown) => refuse(id, error instanceof Error ? error.message : String(error)),
      )
  }

  const request = (id: number | string, method: string, params: Record<string, unknown>) => {
    if (method === METHOD.initialize)
      return reply(id, {
        protocolVersion: PROTOCOL_VERSION,
        hostInfo: { name: 'buff' },
        hostCapabilities: { message: {}, updateModelContext: {}, openLinks: {} },
        hostContext: input.context(),
      })
    if (method === METHOD.message) {
      const text = textOf(params.content)?.trim()
      if (!text) return refuse(id, 'A message needs a text.')
      if (text.length > LIMITS.messageChars)
        return refuse(id, `A message is at most ${LIMITS.messageChars} characters.`)
      if (!input.active()) return refuse(id, 'The plugin is not on screen in the open chat.')
      return settle(id, () => input.onMessage(text))
    }
    if (method === METHOD.context) {
      const text = textOf(params.content)?.trim()
      if (text && text.length > LIMITS.contextChars)
        return refuse(id, `The context is at most ${LIMITS.contextChars} characters.`)
      return settle(id, () => input.onContext?.(text || undefined))
    }
    if (method === METHOD.link) {
      const url = typeof params.url === 'string' ? params.url : ''
      if (!/^https?:\/\//i.test(url)) return refuse(id, 'Only http and https addresses open.')
      if (!input.active() || !input.onLink) return refuse(id, 'Links do not open here.')
      const open = input.onLink
      return settle(id, () => open(url))
    }
    return refuse(id, `Unknown method: ${method}`, UNKNOWN)
  }

  const notification = (method: string, params: Record<string, unknown>) => {
    if (method === METHOD.initialized) {
      ready = true
      return sendBlock()
    }
    if (method === METHOD.size) {
      const height = params.height
      if (typeof height === 'number' && Number.isFinite(height) && height >= 0)
        input.onHeight?.(Math.ceil(height))
      return
    }
    if (method === METHOD.rendered)
      return input.onRendered?.(
        typeof params.height === 'number' && Number.isFinite(params.height)
          ? Math.ceil(params.height)
          : undefined,
      )
    if (method === METHOD.error)
      return input.onError?.(
        (typeof params.message === 'string' ? params.message : 'error').slice(0, LIMITS.errorChars),
      )
    if (method === METHOD.problem)
      return input.onProblem?.(
        (typeof params.message === 'string' ? params.message : 'problem').slice(
          0,
          LIMITS.errorChars,
        ),
      )
    if (method === METHOD.state) {
      const size = JSON.stringify(params.state ?? null).length
      if (size <= LIMITS.stateChars) input.onState?.(params.state)
    }
  }

  return {
    receive(raw) {
      const message = readPluginMessage(raw)
      if (!message) return
      if (message.kind === 'request') request(message.id, message.method, message.params)
      else notification(message.method, message.params)
    },
    blockChanged() {
      if (ready) sendBlock()
    },
    contextChanged() {
      if (ready) notify(METHOD.hostChanged, input.context())
    },
  }
}
