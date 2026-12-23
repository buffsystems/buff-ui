// A chat pulled up past its end asks for the latest messages again (#1242). iOS lets the list go
// past its end and tells how far; Android does not, so there the host's native view (`PullArea`)
// tells how far the finger went on once the list stood at its end.
import { useRef, useState, type ComponentType, type ReactNode } from 'react'
import {
  Animated,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native'
import { NATIVE_DRIVER } from './motion.ts'

/** How far past its end the list is let go for the chat to be asked again, points. */
export const PULL_AT = 64
/** The list goes past its end at half the finger's way, as iOS does it itself. */
const GIVE = 0.5
const BACK_MS = 180

/** What the host's view tells: how far the finger went past the end; `done` — it was let go. */
export interface PullEvent {
  nativeEvent: { distance: number; done: boolean }
}

export type PullArea = ComponentType<{
  active: boolean
  onPull: (event: PullEvent) => void
  style?: StyleProp<ViewStyle>
  children: ReactNode
}>

/** How far the list stands past its end; a list shorter than its window ends at its top. */
export function pastEnd(e: NativeScrollEvent): number {
  const end = Math.max(0, e.contentSize.height - e.layoutMeasurement.height)
  return Math.max(0, e.contentOffset.y - end)
}

export function useEndPull(onPull: (() => void) | undefined) {
  const ask = useRef(onPull)
  ask.current = onPull
  const dragging = useRef(false)
  /** 0 → 1 as the pull nears the point it counts from. */
  const progress = useRef(new Animated.Value(0)).current
  /** How far the list is moved where the system does not move it itself. */
  const shift = useRef(new Animated.Value(0)).current
  const [armed, setArmed] = useState(false)

  const pulled = (over: number) => {
    progress.setValue(Math.min(1, over / PULL_AT))
    setArmed(over >= PULL_AT)
  }
  const letGo = (over: number) => {
    setArmed(false)
    for (const value of [progress, shift])
      Animated.timing(value, {
        toValue: 0,
        duration: BACK_MS,
        useNativeDriver: NATIVE_DRIVER,
      }).start()
    if (over >= PULL_AT) ask.current?.()
  }

  return {
    progress,
    shift,
    armed,
    onScrollBeginDrag: () => {
      dragging.current = true
    },
    onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (dragging.current && ask.current) pulled(pastEnd(e.nativeEvent))
    },
    onScrollEndDrag: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      dragging.current = false
      const over = pastEnd(e.nativeEvent)
      if (over > 0 && ask.current) letGo(over)
    },
    onAreaPull: ({ nativeEvent: { distance, done } }: PullEvent) => {
      const over = distance * GIVE
      if (done) return letGo(over)
      shift.setValue(-over)
      pulled(over)
    },
  }
}
