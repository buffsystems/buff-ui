/** @jsxRuntime automatic */
// A chat's own icon on the phone (#1241): the icon alone, and with the chat's state on its corner —
// the marks the web's `ChatIconMark` draws. Lucide's whole set is the host's (`host.chatGlyph`).
import { View } from 'react-native'
import type { ColorToken } from '../tokens/tokens.ts'
import type { ChatIcon, ChatState } from '../shared/sidebar/menu.ts'
import { Icon } from './Icon.tsx'
import { UnreadCount } from './screens/buffcode/unread-mark.tsx'
import { Text } from './Text.tsx'
import { useHost, useTheme } from './theme.tsx'

const token = (color: string) => `avatar${color[0]?.toUpperCase()}${color.slice(1)}` as ColorToken

/** The colour of a chosen icon in the theme on screen. */
export function useIconColor(): (color: string) => string {
  const { colors } = useTheme()
  return (color) => colors[token(color)] ?? colors.avatarGray
}

export function ChatIconGlyph({ icon, size = 20 }: { icon: ChatIcon; size?: number }) {
  const Glyph = useHost().chatGlyph
  const colorOf = useIconColor()
  if (icon.type === 'none') return null
  if (icon.type === 'emoji')
    return (
      <Text
        accessible={false}
        style={{
          fontSize: size * 0.85,
          lineHeight: size * 1.2,
          textAlign: 'center',
          // An emoji is drawn wider than its size: it takes the room of any other icon, so the
          // titles beside them stand in one line.
          width: size * 1.3,
          marginHorizontal: size * -0.15,
        }}
      >
        {icon.emoji}
      </Text>
    )
  const color = colorOf(icon.color)
  const dot = <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />
  return Glyph ? <Glyph name={icon.name} size={size} color={color} fallback={dot} /> : dot
}

function StateBadge({ state, unread }: { state: ChatState; unread: number }) {
  const { colors: c } = useTheme()
  if (unread > 0 && state === 'unread') return <UnreadCount count={unread} />
  if (state === 'done') return null
  if (state === 'running' || state === 'unread')
    return (
      <View
        style={{
          width: 10,
          height: 10,
          borderRadius: 5,
          borderWidth: 1.5,
          borderColor: c.background,
          backgroundColor: c.primary,
        }}
      />
    )
  return (
    <View style={{ borderRadius: 7, padding: 1, backgroundColor: c.background }}>
      {state === 'waiting' ? (
        <Icon name="circleHelp" size={12} strokeWidth={3} color={c.warning} />
      ) : state === 'error' ? (
        <Icon name="alertTriangle" size={12} strokeWidth={3} color={c.destructive} />
      ) : (
        <Icon name="clock" size={12} strokeWidth={3} color={c.mutedForeground} />
      )}
    </View>
  )
}

/** The icon with the state on its corner; the row says the state aloud. */
export function ChatIconMark({
  icon,
  state = 'done',
  unread = 0,
  size = 20,
}: {
  icon: ChatIcon
  state?: ChatState
  unread?: number
  size?: number
}) {
  const counted = unread > 0 && state === 'unread'
  return (
    <View
      style={{ minWidth: size, minHeight: size, alignItems: 'center', justifyContent: 'center' }}
    >
      <ChatIconGlyph icon={icon} size={size} />
      <View
        style={{ position: 'absolute', ...(counted ? { top: -7 } : { bottom: -4 }), right: -6 }}
      >
        <StateBadge state={state} unread={unread} />
      </View>
    </View>
  )
}
