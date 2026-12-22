/** @jsxRuntime automatic */
// The background tasks a chat holds (#1226): commands and agents that go on beside the turn. Their
// count stands in the lists and in the chat; a press in the chat opens them one by one.
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { taskLine } from '../../../shared/chat/background-tasks.ts'
import { chatWords } from '../../../shared/chat/dictionary.ts'
import type { BackgroundTask } from '../../../shared/chat-model.ts'
import { useNow } from '../../../shared/use-now.ts'
import { Badge } from '../../Badge.tsx'
import { Button } from '../../Button.tsx'
import { Icon } from '../../Icon.tsx'
import { Row, RowGroup } from '../../Row.tsx'
import { ConfirmSheet, Sheet } from '../../Sheet.tsx'
import { Text } from '../../Text.tsx'
import { useLocale, useTheme } from '../../theme.tsx'

/** In a list's row: how many background tasks the chat holds; none — nothing. */
export function BackgroundCount({ count = 0 }: { count?: number }) {
  return count > 0 ? <Badge icon="layers">{count}</Badge> : null
}

/** Over the message box: how many tasks go on, and — the turn is over — that the chat will too. */
export function BackgroundTasksLine({
  count,
  waits,
  onPress,
}: {
  count: number
  /** The turn is over: the agent goes on by itself when a task ends. */
  waits: boolean
  onPress?: () => void
}) {
  const t = chatWords(useLocale())
  const theme = useTheme()
  const label = t('tasks.count', { n: count })
  const note = waits ? t('tasks.waits') : ''
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[label, note].filter(Boolean).join('. ')}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.space(2),
        minHeight: theme.touch,
        paddingHorizontal: theme.space(4),
        paddingVertical: theme.space(1),
        borderTopWidth: 1,
        borderTopColor: theme.colors.border,
        backgroundColor: pressed ? theme.colors.muted : 'transparent',
      })}
    >
      <Icon name="layers" size={16} color={theme.colors.mutedForeground} />
      <View style={{ flex: 1 }}>
        <Text variant="label" tone="fg2" numberOfLines={1}>
          {label}
        </Text>
        {note !== '' && (
          <Text variant="caption" tone="muted">
            {note}
          </Text>
        )}
      </View>
      <Icon name="chevronRight" size={16} color={theme.colors.mutedForeground} />
    </Pressable>
  )
}

/** The tasks one by one: what goes on, for how long, and «Stop»; an agent's row opens its chat. */
export function BackgroundTasksSheet({
  tasks,
  disabled = false,
  onOpen,
  onStop,
  onClose,
}: {
  tasks: readonly BackgroundTask[]
  disabled?: boolean
  onOpen?: (sessionID: string) => void
  onStop?: (id: string) => void
  onClose?: () => void
}) {
  const t = chatWords(useLocale())
  const now = useNow()
  const [asked, setAsked] = useState<BackgroundTask | null>(null)
  // A task that ended while its question was up has nothing left to stop.
  const stopping = asked && tasks.find((task) => task.id === asked.id)
  if (stopping)
    return (
      <ConfirmSheet
        title={t('tasks.stopTitle')}
        text={t('tasks.stopText', { name: stopping.title })}
        confirmLabel={t('tasks.stop')}
        destructive
        onConfirm={() => (setAsked(null), onStop?.(stopping.id))}
        onClose={() => setAsked(null)}
      />
    )
  return (
    <Sheet title={t('tasks.title')} onClose={onClose}>
      <RowGroup>
        {tasks.map((task) => {
          const session = task.sessionID
          return (
            <Row
              key={task.id}
              icon={task.kind === 'agent' ? 'bot' : 'terminal'}
              title={task.title}
              lines={2}
              subtitle={taskLine(task, now, t)}
              {...(session && onOpen ? { onPress: () => onOpen(session) } : {})}
              actions={
                onStop && (
                  <Button
                    size="sm"
                    disabled={disabled}
                    accessibilityLabel={`${t('tasks.stop')}: ${task.title}`}
                    onPress={() => setAsked(task)}
                  >
                    {t('tasks.stop')}
                  </Button>
                )
              }
            />
          )
        })}
      </RowGroup>
    </Sheet>
  )
}
