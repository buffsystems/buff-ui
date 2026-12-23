/** @jsxRuntime automatic */
/*
  Shown over a chat while something from another app is held above it (#1234): one dashed frame
  with what a drop does — the phone's half of the web chat's DropOverlay. The host puts it inside
  the surface that hears the drop.
*/
import './strings/incoming.ts'
import { View } from 'react-native'
import { Icon } from './Icon.tsx'
import { Text } from './Text.tsx'
import { useT, useTheme } from './theme.tsx'

export function DropOverlay() {
  const t = useT()
  const theme = useTheme()
  const c = theme.colors
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        padding: theme.space(3),
      }}
    >
      {/* The chat stays readable under the tint: the person sees where the drop goes. */}
      <View
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          backgroundColor: c.background,
          opacity: 0.8,
        }}
      />
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 2,
          borderStyle: 'dashed',
          borderColor: c.primary,
          borderRadius: theme.radius.lg,
        }}
      >
        {/* On its own plate: over the chat's lines the words would not read. */}
        <View
          style={{
            alignItems: 'center',
            gap: theme.space(2),
            paddingHorizontal: theme.space(5),
            paddingVertical: theme.space(4),
            borderRadius: theme.radius.lg,
            backgroundColor: c.brandSoft,
          }}
        >
          <Icon name="upload" size={32} color={c.brandSoftForeground} />
          <Text variant="heading" style={{ textAlign: 'center', color: c.brandSoftForeground }}>
            {t('incoming.drop')}
          </Text>
        </View>
      </View>
    </View>
  )
}
