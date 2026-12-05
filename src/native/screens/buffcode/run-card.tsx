/** @jsxRuntime automatic */
// The head of an automation's run (#1100) on the phone — the web's and the window's `RunCard`:
// which automation, which run, the runs before and after it, all of them; and what the run was
// refused while nobody was there to answer.
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { Button } from '../../Button.tsx'
import { Icon } from '../../Icon.tsx'
import { Text } from '../../Text.tsx'
import { useT, useTheme } from '../../theme.tsx'
import '../../strings/runs.ts'

export interface RunCardInfo {
  /** The automation's name. */
  title: string
  /** When the run started: «сегодня, 09:00». */
  when: string
  /** The schedule in words, or «удалена» / «на паузе». */
  note?: string
  /** What the run asked for and was refused. */
  denied?: readonly string[]
}

export function RunCard({
  run,
  onPrevious,
  onNext,
  onAllRuns,
}: {
  run: RunCardInfo
  /** Absent — there is no run that way, and no button either. */
  onPrevious?: () => void
  onNext?: () => void
  /** Absent — the automation is gone and so is its history. */
  onAllRuns?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  const c = theme.colors
  const [open, setOpen] = useState(false)
  const denied = run.denied ?? []
  return (
    <View
      accessibilityLabel={`${t('runs.automation')}: ${run.title}`}
      style={{
        borderWidth: 1,
        borderColor: c.border,
        borderRadius: theme.radius.lg,
        backgroundColor: c.card,
        padding: theme.space(3),
        gap: theme.space(2),
      }}
    >
      <View style={{ flexDirection: 'row', gap: theme.space(2), alignItems: 'center' }}>
        <Icon name="calendarClock" size={20} color={c.mutedForeground} />
        <View style={{ flex: 1 }}>
          <Text variant="caption" tone="muted">
            {t('runs.automation')}
          </Text>
          <Text variant="label" numberOfLines={1}>
            {run.title}
          </Text>
          <Text variant="caption" tone="muted">
            {[t('runs.run', { when: run.when }), run.note].filter(Boolean).join(' · ')}
          </Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.space(1) }}>
        {onPrevious && (
          <Button variant="ghost" size="sm" leadingIcon="chevronLeft" onPress={onPrevious}>
            {t('runs.previous')}
          </Button>
        )}
        {onNext && (
          <Button variant="ghost" size="sm" trailingIcon="chevronRight" onPress={onNext}>
            {t('runs.next')}
          </Button>
        )}
        {onAllRuns && (
          <Button variant="ghost" size="sm" leadingIcon="history" onPress={onAllRuns}>
            {t('runs.all')}
          </Button>
        )}
      </View>
      {denied.length > 0 && (
        <View style={{ borderTopWidth: 1, borderTopColor: c.border, paddingTop: theme.space(2) }}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            onPress={() => setOpen(!open)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: theme.space(1.5),
              minHeight: theme.touch,
            }}
          >
            <Icon name="shieldAlert" size={16} color={c.warning} />
            <Text style={{ color: c.warning, flex: 1 }}>
              {t('runs.denied', { n: denied.length })}
            </Text>
            <Icon name={open ? 'chevronDown' : 'chevronRight'} size={16} color={c.warning} />
          </Pressable>
          {open &&
            denied.map((item) => (
              <Text key={item} variant="caption" style={{ paddingLeft: theme.space(6) }}>
                {`• ${item}`}
              </Text>
            ))}
        </View>
      )}
    </View>
  )
}
