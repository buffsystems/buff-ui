/** @jsxRuntime automatic */
import { Pressable, View } from 'react-native'
import { Icon } from '../../Icon.tsx'
import { Spinner } from '../../Spinner.tsx'
import { Text } from '../../Text.tsx'
import { useT, useTheme } from '../../theme.tsx'

/**
 * Back to the chat's end (#1072): a round arrow over the timeline's bottom edge, as the web's
 * `ui-scroll-end` — a dot on it when something new came; a found message the view was not taken
 * to shows the search mark instead. Its words are read aloud only.
 */
export function JumpToLatest({
  fresh = false,
  found = false,
  updating = false,
  onPress,
}: {
  fresh?: boolean
  /** The button leads to a found message the view was not taken to, not to the chat's end. */
  found?: boolean
  /** The latest messages are being asked for (#1242): said here to a reader further up. */
  updating?: boolean
  onPress?: () => void
}) {
  const label = found ? 'buffcode.toFound' : fresh ? 'buffcode.toLatestFresh' : 'buffcode.toLatest'
  const t = useT()
  const theme = useTheme()
  const c = theme.colors
  const size = 40
  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: theme.space(3),
        alignItems: 'center',
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t(label)}
        onPress={onPress}
        // 40 + 2×4 = 48: the touch target.
        hitSlop={4}
        style={({ pressed }) => ({
          minWidth: size,
          height: size,
          flexDirection: 'row',
          gap: theme.space(2),
          paddingHorizontal: updating ? theme.space(3) : 0,
          borderRadius: size / 2,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 1,
          borderColor: c.controlBorder,
          backgroundColor: pressed ? c.muted : c.card,
          shadowColor: '#000',
          shadowOpacity: 0.18,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 2 },
          elevation: 3,
        })}
      >
        {updating && <Spinner />}
        <Icon
          name={found ? 'search' : 'arrowDown'}
          size={18}
          color={c.foreground}
          strokeWidth={2.25}
        />
        {fresh && !found && (
          <View
            style={{
              position: 'absolute',
              top: -2,
              right: -2,
              width: 10,
              height: 10,
              borderRadius: 5,
              borderWidth: 2,
              borderColor: c.card,
              backgroundColor: c.primary,
            }}
          />
        )}
      </Pressable>
    </View>
  )
}

/**
 * The turn is over, yet a background task of the chat still goes (#1215): the chat is not finished,
 * it goes on by itself when the task ends.
 */
export function BackgroundNote() {
  const t = useT()
  const theme = useTheme()
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.space(2),
        paddingHorizontal: theme.space(4),
        paddingVertical: theme.space(2),
      }}
    >
      <Icon name="clock" size={16} color={theme.colors.mutedForeground} />
      <Text variant="caption" tone="muted" style={{ flex: 1 }}>
        {t('buffcode.waitsBackgroundNote')}
      </Text>
    </View>
  )
}

/** In place of the composer while a dock waits for the person's answer. */
export function WaitingAboveNote() {
  const t = useT()
  const theme = useTheme()
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.space(2),
        padding: theme.space(3),
        paddingHorizontal: theme.space(4),
      }}
    >
      <Icon name="info" size={16} color={theme.colors.mutedForeground} />
      <Text variant="caption" tone="muted" style={{ flex: 1 }}>
        {t('buffcode.waitingAbove')}
      </Text>
    </View>
  )
}

/** A subagent's session (#753): the parent session answers, here one only reads. */
export function ReadOnlyNote() {
  const t = useT()
  const theme = useTheme()
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.space(2),
        padding: theme.space(3),
        paddingHorizontal: theme.space(4),
      }}
    >
      <Icon name="eye" size={16} color={theme.colors.mutedForeground} />
      <Text variant="caption" tone="muted" style={{ flex: 1 }}>
        {t('buffcode.subagentReadOnly')}
      </Text>
    </View>
  )
}
