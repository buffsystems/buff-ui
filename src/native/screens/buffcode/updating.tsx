/** @jsxRuntime automatic */
// The chat's latest messages are being asked for (#1242): said where new ones will appear.
import { Animated, useWindowDimensions, View } from 'react-native'
import { Icon } from '../../Icon.tsx'
import { Spinner } from '../../Spinner.tsx'
import { Text } from '../../Text.tsx'
import { useT, useTheme } from '../../theme.tsx'
import { steady } from '../../steady.ts'

/** The line's height at the person's text size: the list is told it is not a new message. */
export function useUpdatingHeight(): number {
  const { fontScale } = useWindowDimensions()
  return Math.round(24 * Math.max(1, fontScale || 1))
}

/** «Обновляем сообщения…» under the last message. */
export function UpdatingLine() {
  const t = useT()
  const theme = useTheme()
  const height = useUpdatingHeight()
  return (
    <View
      accessibilityLiveRegion="polite"
      testID="chat-updating"
      style={{ height, flexDirection: 'row', alignItems: 'center', gap: theme.space(2) }}
    >
      <Spinner />
      <Text variant="caption" tone="muted" numberOfLines={1} style={{ flex: 1 }}>
        {t('buffcode.updating')}
      </Text>
    </View>
  )
}

/** Under a list pulled past its end: what the pull does, and that it is far enough. */
export const PullHint = steady(function PullHint({
  progress,
  armed,
}: {
  progress: Animated.Value
  armed: boolean
}) {
  const t = useT()
  const theme = useTheme()
  const color = armed ? theme.colors.primary : theme.colors.mutedForeground
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: theme.space(4),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: theme.space(2),
        // Not before the list has made room for it: over the last message it would not read.
        opacity: progress.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, 0, 1] }),
      }}
    >
      <Animated.View
        style={{
          transform: [
            {
              rotate: progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }),
            },
          ],
        }}
      >
        <Icon name="refreshCw" size={16} color={color} />
      </Animated.View>
      <Text variant="caption" style={{ color }}>
        {t(armed ? 'buffcode.updateRelease' : 'buffcode.updatePull')}
      </Text>
    </Animated.View>
  )
})
