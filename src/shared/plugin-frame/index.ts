/*
  `@buff/ui/plugin-frame` (#595, #980): everything a client needs to draw a chat plugin in an
  isolated frame, without a face — the page, the bridge, the protocol and the client's side of it.
*/
export { BRIDGE } from './bridge.ts'
export { KIT_CSS } from './kit.gen.ts'
export {
  createPluginHost,
  EMPTY_HEIGHT,
  MAX_HEIGHT,
  type PluginHost,
  type PluginHostInput,
} from './host.ts'
export {
  FRAME_POLICY,
  hostContext,
  pluginPage,
  pluginVariables,
  schemeOf,
  type PageFonts,
} from './page.ts'
export { FRAME_SHELL, FRAME_SHELL_POLICY, SHELL_READY } from './shell.ts'
export {
  LIMITS as PLUGIN_LIMITS,
  METHOD as PLUGIN_METHOD,
  PROTOCOL_VERSION as PLUGIN_PROTOCOL_VERSION,
  readPluginMessage,
  type Block as PluginBlock,
  type HostContext as PluginHostContext,
  type Theme as PluginTheme,
} from './protocol.ts'
