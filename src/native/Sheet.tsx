/** @jsxRuntime automatic */
import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from 'react'
import {
  AccessibilityInfo,
  Animated,
  BackHandler,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native'
import { Button, IconButton } from './Button.tsx'
import { NATIVE_DRIVER, useAppear } from './motion.ts'
import { focusOn, returnTo, takeOpener } from './opener.ts'
import { useWide } from './wide.ts'
import { Text } from './Text.tsx'
import { useAndroidReader, useHost, useT, useTheme } from './theme.tsx'

/** The sheet rises from below as the scrim fades in; a pull past this closes it. */
const RISE_MS = 240
const RISE_FROM = 360
const PULL_TO_CLOSE = 96

/** A pull that closes: far enough, or fast enough. */
export const pullCloses = (dy: number, vy: number): boolean => dy > PULL_TO_CLOSE || vy > 1

/** The sheet's entrance and the pull on its handle (#692): it rises, and follows the finger. */
export function useSheetMotion(onClose?: () => void) {
  const appear = useAppear(RISE_MS)
  const pull = useRef(new Animated.Value(0)).current
  // The latest `onClose` without a new responder per render: a gesture under way keeps its own.
  const close = useRef(onClose)
  close.current = onClose
  const handle = useMemo(() => {
    const back = () => Animated.spring(pull, { toValue: 0, useNativeDriver: NATIVE_DRIVER }).start()
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => !!close.current && g.dy > 4,
      onPanResponderMove: (_, g) => pull.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_, g) => {
        if (close.current && pullCloses(g.dy, g.vy)) close.current()
        // Back up in every case (C3-01): a sheet that only asks about unsaved text stays, and
        // must not stay lowered with its question under the screen's edge. One that closes
        // is gone before the spring shows.
        back()
      },
      // A pull another responder took over (the list inside began to scroll) ends without a
      // release: the sheet goes back up all the same (C4-08).
      onPanResponderTerminate: back,
    })
  }, [pull])
  const translateY = Animated.add(
    pull,
    appear.interpolate({ inputRange: [0, 1], outputRange: [RISE_FROM, 0] }),
  )
  return { appear, translateY, handle: handle.panHandlers }
}

/**
 * An overlay for a person who uses TalkBack (C1-34): Android has no «this view is modal» — a
 * swipe would walk out of a sheet into the dimmed page under it. With the reader on, the overlay
 * is drawn in a window of its own, which is the one thing Android keeps the reader inside.
 * Without the reader nothing changes: the overlay stays in the screen's own tree.
 */
export function ReaderModal({ onClose, children }: { onClose?: () => void; children: ReactNode }) {
  const reader = useAndroidReader()
  const { safeArea: SafeArea = Fragment } = useHost()
  if (!reader) return <>{children}</>
  return (
    <Modal transparent statusBarTranslucent animationType="none" onRequestClose={onClose}>
      <SafeArea>
        {/* A window of its own is not resized by the keyboard: its fields are lifted here. */}
        <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
          {children}
        </KeyboardAvoidingView>
      </SafeArea>
    </Modal>
  )
}

/** On a wide window the sheet is a card in the middle, not a strip across a tablet (FF-01). */
const WIDE_WIDTH = 560

/**
 * What an overlay owes a person who does not see it (#972: AX-01, R1-07, R7-01): the screen
 * reader's focus goes into it as it opens and back to the control that opened it as it closes;
 * Android's «back» closes it instead of leaving the screen under it.
 */
export function useOverlay(onClose?: () => void) {
  const title = useRef<ComponentRef<typeof View>>(null)
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const opener = takeOpener()
    focusOn(title.current)
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!close.current) return false
      close.current()
      return true
    })
    return () => {
      back.remove()
      returnTo(opener)
    }
  }, [])
  return title
}

/**
 * A bottom sheet, drawn over the screen it belongs to. Presentational: the host decides
 * when it is open; `onClose` fires from the scrim, the close button, a pull on the handle,
 * Android's «back» and a screen reader's «escape».
 */
export function Sheet({
  title,
  onClose,
  children,
  footer,
  unsaved = false,
}: {
  title?: string
  onClose?: () => void
  children: ReactNode
  footer?: ReactNode
  /** The sheet holds text not saved yet: closing it asks first instead of dropping it. */
  unsaved?: boolean
}) {
  const theme = useTheme()
  const t = useT()
  const [asking, setAsking] = useState(false)
  // With unsaved text every way out asks — the first time and every time after (C2-06): only
  // «do not save» closes. Saved or emptied, the question goes.
  const close = onClose && unsaved ? () => setAsking(true) : onClose
  useEffect(() => {
    if (!unsaved) setAsking(false)
  }, [unsaved])
  // Said aloud where a live region is not (C3-12): iOS shows the question in silence otherwise.
  useEffect(() => {
    if (asking && Platform.OS === 'ios')
      AccessibilityInfo.announceForAccessibility(t('common.unsavedAsk'))
  }, [asking, t])
  const motion = useSheetMotion(close)
  const head = useOverlay(close)
  const { wide } = useWide()
  return (
    <ReaderModal {...(close ? { onClose: close } : {})}>
      <View
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          justifyContent: 'flex-end',
          alignItems: wide ? 'center' : 'stretch',
        }}
      >
        <Animated.View
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            opacity: motion.appear,
          }}
        >
          {/* For a touch only: a screen reader closes by «✕», «back» or its escape — a second
            «Close» read before the title is noise. */}
          <Pressable
            accessible={false}
            importantForAccessibility="no"
            onPress={close}
            style={{ flex: 1, backgroundColor: 'rgba(5, 8, 16, 0.5)' }}
          />
        </Animated.View>
        <Animated.View
          accessibilityViewIsModal
          {...(close ? { onAccessibilityEscape: close } : {})}
          style={{
            maxHeight: '85%',
            ...(wide ? { width: WIDE_WIDTH } : {}),
            borderTopLeftRadius: theme.radius.lg + 6,
            borderTopRightRadius: theme.radius.lg + 6,
            backgroundColor: theme.colors.popover,
            // In dark the dimmed screen and the sheet are close in tone: a hairline draws its edge.
            borderTopWidth: theme.scheme === 'dark' ? 1 : 0,
            borderColor: theme.colors.border,
            paddingBottom: theme.space(6),
            transform: [{ translateY: motion.translateY }],
          }}
        >
          <View {...motion.handle}>
            <View style={{ alignItems: 'center', paddingTop: 8 }}>
              <View
                style={{
                  width: 36,
                  height: 4,
                  borderRadius: 4,
                  backgroundColor: theme.colors.borderStrong,
                }}
              />
            </View>
            {title && (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingLeft: theme.space(4),
                  paddingRight: theme.space(2),
                  paddingTop: theme.space(2),
                }}
              >
                <View ref={head} accessible accessibilityRole="header" style={{ flex: 1 }}>
                  <Text variant="heading">{title}</Text>
                </View>
                <IconButton icon="x" label={t('common.close')} onPress={close} size="sm" />
              </View>
            )}
          </View>
          {/* A long list (projects, installs) scrolls inside the sheet; title and footer stay. */}
          <ScrollView
            style={{ flexGrow: 0, flexShrink: 1 }}
            contentContainerStyle={{
              paddingHorizontal: theme.space(4),
              paddingTop: theme.space(3),
              gap: theme.space(3),
            }}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
          {(footer || asking) && (
            <View
              style={{
                paddingHorizontal: theme.space(4),
                paddingTop: theme.space(4),
                gap: theme.space(2),
              }}
            >
              {/* The question stands over the sheet's own actions: «Save» stays one press away. */}
              {asking && (
                <View
                  accessibilityLiveRegion="polite"
                  style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space(2) }}
                >
                  <Text tone="fg2" style={{ flex: 1 }}>
                    {t('common.unsavedAsk')}
                  </Text>
                  <Button size="sm" variant="ghost" onPress={onClose}>
                    {t('common.unsavedDrop')}
                  </Button>
                </View>
              )}
              {footer}
            </View>
          )}
        </Animated.View>
      </View>
    </ReaderModal>
  )
}

/**
 * A yes/no question in a sheet: title, text, a primary (or destructive) action and cancel. A third
 * way out that is neither («Только переписку») goes between them; `children` — what the action
 * needs between the text and the actions (the files a rewind brings back).
 */
export function ConfirmSheet({
  title,
  text,
  confirmLabel,
  destructive = false,
  secondaryLabel,
  onConfirm,
  onSecondary,
  onClose,
  children,
}: {
  title: string
  text?: string
  confirmLabel: string
  destructive?: boolean
  secondaryLabel?: string
  onConfirm?: () => void
  onSecondary?: () => void
  onClose?: () => void
  children?: ReactNode
}) {
  const t = useT()
  return (
    <Sheet title={title} onClose={onClose}>
      {text && <Text tone="fg2">{text}</Text>}
      {children}
      <View style={{ gap: 8, paddingTop: 8 }}>
        <SheetAction label={confirmLabel} primary destructive={destructive} onPress={onConfirm} />
        {secondaryLabel && onSecondary && (
          <SheetAction label={secondaryLabel} onPress={onSecondary} />
        )}
        <SheetAction label={t('common.cancel')} onPress={onClose} />
      </View>
    </Sheet>
  )
}

function SheetAction({
  label,
  primary = false,
  destructive = false,
  onPress,
}: {
  label: string
  primary?: boolean
  destructive?: boolean
  onPress?: () => void
}) {
  const theme = useTheme()
  const c = theme.colors
  const bg = destructive ? c.destructive : primary ? c.primary : c.secondary
  const fg = destructive
    ? c.destructiveForeground
    : primary
      ? c.primaryForeground
      : c.secondaryForeground
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        height: 48,
        borderRadius: theme.radius.md,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <Text variant="label" style={{ color: fg, fontSize: 15, fontWeight: '600' }}>
        {label}
      </Text>
    </Pressable>
  )
}
