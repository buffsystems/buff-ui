/** @jsxRuntime automatic */
import { View } from 'react-native'
import { Breath } from './Breath.tsx'
import { Icon } from './Icon.tsx'
import { useReduceMotion } from './motion.ts'
import { useT, useTheme } from './theme.tsx'

/** A breath of the waiting mark takes 2 s, as Buff Code's splash pulse. */
const BREATH_MS = 2000
const FADES_TO = 0.4
const SPINNER_SIZE = { small: 20, large: 36 } as const

/**
  The one waiting indicator (#690): the brand's brain breathing, as on Buff Code's splash —
  never the platform's spinner. Still when the person asked the system to reduce motion.
*/
export function Spinner({ size = 'small', color }: { size?: 'small' | 'large'; color?: string }) {
  const theme = useTheme()
  const t = useT()
  const reduce = useReduceMotion()
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={t('common.loading')}>
      <Breath active={!reduce} low={FADES_TO} ms={BREATH_MS}>
        <Icon name="brain" size={SPINNER_SIZE[size]} color={color ?? theme.colors.primary} />
      </Breath>
    </View>
  )
}
