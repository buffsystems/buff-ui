/** @jsxRuntime automatic */
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from 'react'
import { Keyboard, Platform, Pressable, ScrollView, TextInput, View } from 'react-native'
import { Badge } from '../../Badge.tsx'
import { IconButton } from '../../Button.tsx'
import { Skeleton, Spinner } from '../../Feedback.tsx'
import { Icon } from '../../Icon.tsx'
import type { IconName } from '../../icons.ts'
import { useKeyboardShown } from '../../keyboard.ts'
import { Text } from '../../Text.tsx'
import { useT, useTheme } from '../../theme.tsx'

/** The body's room above the keyboard's edge once a field is scrolled into view. */
const FIELD_GAP = 12

/**
 * The person's answer is on its way (#1236): whatever dock is up, its frame shows that instead of
 * the question. The dock itself stays mounted — an answer that did not go leaves the picks as made.
 */
export const DockSending = createContext(false)

function AnswerSending() {
  const t = useT()
  const theme = useTheme()
  return (
    <View style={{ gap: theme.space(3) }}>
      <Skeleton width="90%" />
      <Skeleton width="60%" />
      <View
        accessibilityLiveRegion="polite"
        style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space(2) }}
      >
        <Spinner />
        <Text variant="label" tone="muted">
          {t('buffcode.answerSending')}
        </Text>
      </View>
    </View>
  )
}

/**
 * The frame of a dock above the composer: a tinted card with a title row, body and actions.
 * A dock may be taller than what is left of the screen — a long question over an open keyboard
 * (#935) — so the title and the actions stay put and the body between them scrolls. The field
 * being typed in is kept in sight, and the keyboard can be put away: by the button in the title
 * row, by dragging the body, by a tap beside the field.
 * The dock folds to one line (#1240), so what the agent wrote before it asked can be read; what was
 * picked or typed lives in the dock itself and is there when it opens again.
 */
export function DockFrame({
  icon,
  title,
  badge,
  summary,
  steps,
  warning = false,
  children,
  footer,
}: {
  icon: IconName
  title: string
  badge?: string
  /** What is asked, for the folded line. */
  summary?: string
  /** Ways to the other questions, in the title row. */
  steps?: ReactNode
  warning?: boolean
  children?: ReactNode
  footer: ReactNode
}) {
  const t = useT()
  const theme = useTheme()
  const c = theme.colors
  const keyboard = useKeyboardShown()
  const sending = useContext(DockSending)
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null)
  const content = useRef<ComponentRef<typeof View>>(null)
  const [viewport, setViewport] = useState(0)
  const [folded, setFolded] = useState(false)

  // The field being typed in comes into sight: when the keyboard takes its half of the screen
  // and whenever the body's room changes under it.
  useEffect(() => {
    if (!keyboard || !viewport) return
    const field = TextInput.State.currentlyFocusedInput?.()
    const inner = content.current
    if (!field || !inner) return
    field.measureLayout(
      inner,
      (_x, y, _w, height) =>
        scroll.current?.scrollTo({ y: Math.max(0, y + height + FIELD_GAP - viewport) }),
      () => undefined,
    )
  }, [keyboard, viewport])

  if (folded && !sending)
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[t('buffcode.dockUnfold'), title, badge, summary]
          .filter(Boolean)
          .join('. ')}
        accessibilityState={{ expanded: false }}
        aria-expanded={false}
        onPress={() => setFolded(false)}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.space(2),
          minHeight: theme.touch,
          marginHorizontal: theme.space(3),
          marginBottom: theme.space(2),
          borderRadius: theme.radius.lg,
          borderWidth: 1,
          borderColor: warning ? c.warning : c.borderStrong,
          backgroundColor: c.popover,
          paddingHorizontal: theme.space(3),
          paddingVertical: theme.space(2),
          opacity: pressed ? 0.8 : 1,
        })}
      >
        <Icon name={icon} size={18} color={warning ? c.warning : c.primary} />
        <View style={{ flex: 1 }}>
          <Text variant="label" style={{ fontWeight: '600' }} numberOfLines={1}>
            {title}
          </Text>
          {summary && (
            <Text variant="caption" tone="muted" numberOfLines={1}>
              {summary}
            </Text>
          )}
        </View>
        {badge && <Badge tone="neutral">{badge}</Badge>}
        <View style={{ transform: [{ rotate: '180deg' }] }}>
          <Icon name="chevronDown" size={18} color={c.mutedForeground} />
        </View>
      </Pressable>
    )

  return (
    <View
      accessibilityRole="alert"
      style={{
        // With the keyboard up the dock may take all that is left; without it a part of the
        // conversation stays in sight above.
        flexShrink: 1,
        maxHeight: keyboard ? '100%' : '80%',
        marginHorizontal: theme.space(3),
        marginBottom: theme.space(2),
        borderRadius: theme.radius.lg,
        borderWidth: 1,
        borderColor: warning ? c.warning : c.borderStrong,
        backgroundColor: c.popover,
        padding: theme.space(3),
        gap: theme.space(3),
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space(2) }}>
        <Icon name={icon} size={18} color={warning ? c.warning : c.primary} />
        <Text variant="label" style={{ flex: 1, fontWeight: '600' }}>
          {title}
        </Text>
        {!sending && (steps ?? (badge && <Badge tone="neutral">{badge}</Badge>))}
        {/* One arrow, one step at a time: first the keyboard goes away, then the dock folds. */}
        {keyboard ? (
          <IconButton
            icon="chevronDown"
            size="sm"
            label={t('common.hideKeyboard')}
            onPress={() => Keyboard.dismiss()}
          />
        ) : (
          !sending && (
            <IconButton
              icon="chevronDown"
              size="sm"
              label={t('buffcode.dockFold')}
              onPress={() => setFolded(true)}
            />
          )
        )}
      </View>
      <ScrollView
        ref={scroll}
        testID="dock-body"
        style={{ flexGrow: 0, flexShrink: 1 }}
        onLayout={(e) => setViewport(e.nativeEvent.layout.height)}
        // A tap on an option or a button acts at once; a tap beside them puts the keyboard away.
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      >
        <View ref={content} style={{ gap: theme.space(3) }}>
          {sending ? <AnswerSending /> : children}
        </View>
      </ScrollView>
      {!sending && (
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'flex-end',
            gap: theme.space(2),
            flexWrap: 'wrap',
          }}
        >
          {footer}
        </View>
      )}
    </View>
  )
}
