/** @jsxRuntime automatic */
// How many answers came since a chat was last looked at (#1233), in every list of chats. A filled
// number: the bare blue dot at a row's other end already says «works».
import type { ReactNode } from 'react'
import { View } from 'react-native'
import { Text } from '../../Text.tsx'
import { useTheme } from '../../theme.tsx'

/** Past this the exact number says nothing more, and it would not fit on an icon. */
const SHOWN_MAX = 99

/** The number itself; none — nothing. The row it stands in says it aloud. */
export function UnreadCount({ count = 0 }: { count?: number }) {
  const { colors } = useTheme()
  if (count <= 0) return null
  return (
    <View
      style={{
        minWidth: 18,
        height: 18,
        paddingHorizontal: 4,
        borderRadius: 9,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text
        variant="caption"
        numberOfLines={1}
        style={{
          color: colors.primaryForeground,
          fontSize: 11,
          lineHeight: 14,
          fontWeight: '700',
        }}
      >
        {count > SHOWN_MAX ? `${SHOWN_MAX}+` : String(count)}
      </Text>
    </View>
  )
}

/** The number on the corner of a row's icon; a longer one grows over the icon, not the title. */
export function UnreadMark({ count = 0, children }: { count?: number; children: ReactNode }) {
  if (count <= 0) return children
  return (
    <View>
      {children}
      <View style={{ position: 'absolute', top: -7, right: -6 }}>
        <UnreadCount count={count} />
      </View>
    </View>
  )
}

/** The answers not seen in a group's chats, together. */
export const unreadIn = (chats: readonly { unread?: number }[]): number =>
  chats.reduce((n, chat) => n + (chat.unread ?? 0), 0)
