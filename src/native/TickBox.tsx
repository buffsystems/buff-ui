/** @jsxRuntime automatic */
import { Pressable, View } from 'react-native'
import { Icon } from './Icon.tsx'
import { useTheme } from './theme.tsx'

/**
 * The tick of a list that is picked in parts: the square mark of a multiple choice (Choice),
 * filled with a check when all under it is picked and with a dash when some is.
 */
export function TickBox({
  label,
  tick,
  disabled = false,
  onPress,
}: {
  label: string
  tick: 'all' | 'some' | 'none'
  disabled?: boolean
  onPress: () => void
}) {
  const c = useTheme().colors
  const filled = tick !== 'none'
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: tick === 'some' ? 'mixed' : tick === 'all', disabled }}
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      hitSlop={10}
      style={{
        width: 20,
        height: 20,
        borderRadius: 5,
        borderWidth: 2,
        borderColor: filled ? c.primary : c.borderStrong,
        backgroundColor: filled ? c.primary : 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.4 : 1,
      }}
    >
      {tick === 'all' && (
        <Icon name="check" size={12} color={c.primaryForeground} strokeWidth={3} />
      )}
      {tick === 'some' && (
        <View
          style={{ width: 10, height: 2, borderRadius: 1, backgroundColor: c.primaryForeground }}
        />
      )}
    </Pressable>
  )
}
