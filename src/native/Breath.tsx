/** @jsxRuntime automatic */
import { useMemo, type ReactNode } from 'react'
import { Platform, StyleSheet, View, type ViewStyle } from 'react-native'
import { useHost } from './theme.tsx'

export interface BreathProps {
  /** Off — the children stand still, fully drawn. */
  active: boolean
  /** How far they fade, 0–1. */
  low: number
  /** A whole breath, there and back. */
  ms: number
  children: ReactNode
}

/**
  Its children fade and come back, on and on (#1303). The system runs it, not the app: CSS on the
  web, the host's native view in the app — an endless `Animated` loop wakes the app on every frame
  of the screen. A host that has no such view leaves them still.
*/
export function Breath(props: BreathProps) {
  const { breath: Native } = useHost()
  return Native ? <Native {...props} /> : <CssBreath {...props} />
}

function CssBreath({ active, low, ms, children }: BreathProps) {
  const breath = useMemo(() => css(low, ms), [low, ms])
  return <View style={Platform.OS === 'web' && active && breath}>{children}</View>
}

/**
  react-native-web makes keyframes only of a created style, not of one given in place; React
  Native's types do not know them.
*/
const css = (low: number, ms: number): ViewStyle =>
  StyleSheet.create({
    breath: {
      animationKeyframes: [{ from: { opacity: 1 }, to: { opacity: low } }],
      animationDuration: `${ms / 2}ms`,
      animationTimingFunction: 'ease-in-out',
      animationDirection: 'alternate',
      animationIterationCount: 'infinite',
    } as ViewStyle,
  }).breath
