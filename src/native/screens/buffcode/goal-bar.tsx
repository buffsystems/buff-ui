/** @jsxRuntime automatic */
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { Button } from '../../Button.tsx'
import { Icon } from '../../Icon.tsx'
import { Prose } from '../../Prose.tsx'
import { Sheet } from '../../Sheet.tsx'
import { Text } from '../../Text.tsx'
import { useT, useTheme } from '../../theme.tsx'
import type { GoalBarState } from './model.ts'

/**
 * The session's goal above the composer (#711), as in the window: the goal line, the last check's
 * reason, and Task / Pause / Resume / Reset. The app builds `line` with BuffGoal.line; «Task»
 * (#1004) asks the screen to open the goal's whole text (GoalTaskSheet).
 */
export function GoalBar({
  goal,
  disabled = false,
  onPause,
  onResume,
  onClear,
  onTask,
}: {
  goal: GoalBarState
  disabled?: boolean
  /** «Задача» (#1004): the screen opens the whole task in a sheet of its own. */
  onTask?: () => void
  onPause?: () => void
  onResume?: () => void
  onClear?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  const c = theme.colors
  const running = goal.status === 'active' || goal.status === 'checking'
  return (
    <View
      style={{
        gap: theme.space(1),
        paddingHorizontal: theme.space(4),
        paddingVertical: theme.space(2),
        borderTopWidth: 1,
        borderTopColor: c.border,
        backgroundColor: c.muted,
        opacity: disabled ? 0.6 : 1,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space(2) }}>
        <Icon name="microscope" size={14} color={c.brandSoftForeground} />
        <Text variant="caption" numberOfLines={2} style={{ flex: 1, fontWeight: '500' }}>
          {goal.line}
        </Text>
        {goal.text && onTask ? (
          <Button size="sm" variant="ghost" onPress={onTask}>
            {t('buffcode.goalTask')}
          </Button>
        ) : null}
        {running && (
          <Button size="sm" variant="ghost" onPress={onPause} disabled={disabled}>
            {t('buffcode.goalPause')}
          </Button>
        )}
        {goal.status === 'paused' && (
          <Button size="sm" variant="ghost" onPress={onResume} disabled={disabled}>
            {t('buffcode.goalResume')}
          </Button>
        )}
        <Button size="sm" variant="ghost" onPress={onClear} disabled={disabled}>
          {t('buffcode.goalReset')}
        </Button>
      </View>
      {goal.reason ? <GoalReason key={goal.reason} reason={goal.reason} /> : null}
    </View>
  )
}

const REASON_LINES = 2

/**
 * The last check's reason (#1020): two lines at first, a tap shows it whole and folds it back. A
 * hidden copy measures the whole text, so the chevron shows only when lines are cut; a new reason
 * (the bar keys it) starts folded again.
 */
function GoalReason({ reason }: { reason: string }) {
  const t = useT()
  const theme = useTheme()
  const [open, setOpen] = useState(false)
  const [whole, setWhole] = useState(0)
  const [shown, setShown] = useState(0)
  const cut = open || whole > shown + 1
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(open ? 'buffcode.goalReasonCollapse' : 'buffcode.goalReasonExpand')}
      aria-expanded={open}
      onPress={() => setOpen(!open)}
      style={{ flexDirection: 'row', alignItems: 'flex-start', gap: theme.space(2) }}
    >
      <View style={{ flex: 1 }}>
        <Text
          variant="caption"
          tone="muted"
          numberOfLines={open ? undefined : REASON_LINES}
          onLayout={(e) => setShown(e.nativeEvent.layout.height)}
        >
          {reason}
        </Text>
        <Text
          aria-hidden
          importantForAccessibility="no-hide-descendants"
          variant="caption"
          pointerEvents="none"
          style={{ position: 'absolute', left: 0, right: 0, opacity: 0, userSelect: 'none' }}
          onLayout={(e) => setWhole(e.nativeEvent.layout.height)}
        >
          {reason}
        </Text>
      </View>
      {cut ? (
        <View style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}>
          <Icon name="chevronDown" size={14} color={theme.colors.mutedForeground} />
        </View>
      ) : null}
    </Pressable>
  )
}

/** The goal's whole task (#1004), as the person set it: a sheet over the session's screen. */
export function GoalTaskSheet({ text, onClose }: { text: string; onClose: () => void }) {
  const t = useT()
  return (
    <Sheet title={t('buffcode.goalTaskTitle')} onClose={onClose}>
      <Prose markdown={text} />
    </Sheet>
  )
}
