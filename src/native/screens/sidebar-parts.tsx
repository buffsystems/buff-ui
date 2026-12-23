/** @jsxRuntime automatic */
// The drawer's building blocks (#994): shared by the install drawer and the start screen's part.
import { Pressable, View, type ViewStyle } from 'react-native'
import { StatusDot } from '../Badge.tsx'
import { Icon } from '../Icon.tsx'
import type { IconName } from '../icons.ts'
import { Text } from '../Text.tsx'
import { useTheme } from '../theme.tsx'

/** A chat in a list: what its mark at the row's end says of it. */
export interface DrawerSession {
  running?: boolean
  background?: boolean
  backgroundTasks?: number
  attention?: boolean
}

/** One row of the drawer: an icon or avatar, a label, a badge or mark; `active` is the current place. */
export function DrawerRow({
  leading,
  icon,
  label,
  said,
  caption,
  trailing,
  aside,
  expanded,
  active = false,
  strong = false,
  indent = false,
  onPress,
}: {
  leading?: React.ReactNode
  icon?: IconName
  label: string
  /** What a screen reader says, when the row shows more than its label says. */
  said?: string
  /** A second line under the label, muted. */
  caption?: string
  trailing?: React.ReactNode
  /** A button of its own beside the row (#952): outside the row's press area, never nested in it. */
  aside?: React.ReactNode
  /** The row opens and closes what is under it: told to a screen reader. */
  expanded?: boolean
  active?: boolean
  /** The install the drawer is open on: named stronger, not highlighted. */
  strong?: boolean
  indent?: boolean
  /** Without it the row is a plain label: a heading row whose `trailing` may hold a button. */
  onPress?: () => void
}) {
  const theme = useTheme()
  const c = theme.colors
  const frame = (pressed: boolean): ViewStyle => ({
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(3),
    minHeight: theme.touch,
    paddingLeft: indent ? theme.space(10) : theme.space(4),
    paddingRight: theme.space(3),
    borderRadius: theme.radius.md,
    backgroundColor: active ? c.accent : pressed ? c.muted : 'transparent',
  })
  const body = (
    <>
      {leading ??
        (icon && (
          <Icon name={icon} size={20} color={active ? c.accentForeground : c.mutedForeground} />
        ))}
      <View style={{ flex: 1 }}>
        <Text
          variant="label"
          numberOfLines={1}
          style={{
            color: active ? c.accentForeground : c.foreground,
            ...(strong ? { fontWeight: '600' as const } : {}),
          }}
        >
          {label}
        </Text>
        {caption && (
          <Text variant="caption" tone="muted" numberOfLines={1}>
            {caption}
          </Text>
        )}
      </View>
      {trailing}
    </>
  )
  // A row that goes nowhere is no button — so a button in its `trailing` is not nested in one.
  if (!onPress) return <View style={frame(false)}>{body}</View>
  const row = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={said ?? label}
      accessibilityState={{ selected: active }}
      aria-expanded={expanded}
      onPress={onPress}
      style={({ pressed }) => [
        frame(pressed),
        aside ? { flex: 1, paddingRight: theme.space(1) } : null,
      ]}
    >
      {body}
    </Pressable>
  )
  if (!aside) return row
  return (
    // The buttons beside the row stand close to the edge (#1068): the label has the room.
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingRight: theme.space(1) }}>
      {row}
      {aside}
    </View>
  )
}

/** A line under an open project that is no row: its sessions are coming, or it has none. */
export function Note({ children }: { children: string }) {
  const theme = useTheme()
  return (
    <Text
      variant="caption"
      tone="muted"
      style={{ paddingLeft: theme.space(10), paddingVertical: theme.space(2) }}
    >
      {children}
    </Text>
  )
}

/**
 * The mark at a row's end, one for every list: the drawer's question where the chat waits for the
 * person (#1232) — its turn stands until then, so it comes before «at work»; a breathing dot while
 * the agent works, a still one while a background task is waited for.
 */
export function SessionMark({ session }: { session: DrawerSession }) {
  const theme = useTheme()
  if (session.attention) return <Icon name="circleHelp" size={18} color={theme.colors.warning} />
  if (session.running) return <StatusDot tone="info" pulse />
  if (session.background) return <StatusDot tone="info" />
  return null
}

export function Heading({ children, action }: { children: string; action?: React.ReactNode }) {
  const theme = useTheme()
  const text = (
    <Text
      variant="caption"
      tone="muted"
      style={{
        flex: action ? 1 : undefined,
        paddingHorizontal: theme.space(4),
        paddingTop: action ? 0 : theme.space(4),
        paddingBottom: action ? 0 : 4,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
      }}
    >
      {children}
    </Text>
  )
  if (!action) return text
  // A heading with its own action (#1007): the «+» that adds to the list under it.
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingTop: theme.space(2),
        paddingRight: theme.space(1),
      }}
    >
      {text}
      {action}
    </View>
  )
}
